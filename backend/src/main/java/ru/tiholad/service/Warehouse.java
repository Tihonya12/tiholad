package ru.tiholad.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import ru.tiholad.config.Database;
import ru.tiholad.domain.*;
import ru.tiholad.dto.*;
import ru.tiholad.error.Problem;

import java.io.IOException;
import java.nio.file.Path;
import java.sql.*;
import java.time.*;
import java.util.*;

import static ru.tiholad.config.Database.today;
import static ru.tiholad.domain.StockRepository.*;

public final class Warehouse {
    private static final LocalDate EARLIEST_DELIVERY = LocalDate.of(2020, 1, 1);
    private final Database database;
    private List<Product> products;
    private List<Drink> drinks;

    public Warehouse(Path file, ObjectMapper json) throws IOException, SQLException {
        database = new Database(file);
        try (Connection db = database.open()) {
            db.setAutoCommit(false);
            database.initialize(db, json);
            loadCatalog(db);
            db.commit();
        }
    }

    private void loadCatalog(Connection db) throws SQLException {
        products = new ArrayList<>();
        drinks = new ArrayList<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT id, name, unit, zone, icon, minimum FROM products ORDER BY id")) {
            while (rows.next()) {
                products.add(new Product(rows.getInt(1), rows.getString(2), rows.getString(3),
                        rows.getString(4), rows.getString(5), rows.getInt(6)));
            }
        }
        Map<Integer, List<Ingredient>> recipes = new HashMap<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT drink_id, product_id, quantity FROM recipes ORDER BY drink_id, position")) {
            while (rows.next()) {
                recipes.computeIfAbsent(rows.getInt(1), ignored -> new ArrayList<>())
                        .add(new Ingredient(rows.getInt(2), rows.getInt(3)));
            }
        }
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT id, name, category, volume_ml FROM drinks ORDER BY id")) {
            while (rows.next()) {
                int id = rows.getInt(1);
                drinks.add(new Drink(id, rows.getString(2), rows.getString(3), rows.getInt(4),
                        List.copyOf(recipes.get(id))));
            }
        }
    }

    public synchronized Snapshot read() throws SQLException {
        try (Connection db = database.open()) {
            db.setAutoCommit(false);
            Snapshot result = snapshot(db, today());
            db.commit();
            return result;
        }
    }

    // Обрабатываем операции по очереди, чтобы два заказа не использовали один и тот же остаток.
    public synchronized Mutation change(String operation, JsonNode payload) throws SQLException {
        if (payload == null || !payload.isObject()) {
            throw new Problem(400, "Ожидается объект JSON.");
        }
        String token = payload.path("requestId").asText("");
        if (!token.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")) {
            throw new Problem(400, "Неверный идентификатор операции.");
        }
        LocalDate date = today();
        try (Connection db = database.open()) {
            // Все изменения записываем одной транзакцией. При ошибке отменяем их целиком.
            db.setAutoCommit(false);
            try {
                // Если браузер повторил тот же запрос, находим ID операции по requestId и не списываем продукты дважды.
                Long existing = previousResult(db, token, operation, payload.toString());
                long id;
                if (existing != null) {
                    id = existing;
                } else {
                    String timestamp = Instant.now().toString();
                    id = switch (operation) {
                        case "deliveries" -> receive(db, payload, date, timestamp);
                        case "orders" -> checkout(db, payload, date, timestamp);
                        case "writeoffs" -> writeOff(db, payload, timestamp);
                        default -> throw new IllegalArgumentException(operation);
                    };
                    execute(db, "INSERT INTO completed_requests VALUES (?, ?, ?, ?)",
                            token, operation, payload.toString(), id);
                }
                Snapshot result = snapshot(db, date);
                db.commit();
                return new Mutation(id, result);
            } catch (SQLException | RuntimeException failure) {
                db.rollback();
                throw failure;
            }
        }
    }

    private Long previousResult(Connection db, String token, String operation, String payload) throws SQLException {
        try (var stmt = prepared(db, "SELECT operation, payload, result_id FROM completed_requests WHERE token = ?", token);
             var rows = stmt.executeQuery()) {
            if (!rows.next()) return null;
            if (!operation.equals(rows.getString(1)) || !payload.equals(rows.getString(2))) {
                throw new Problem(409, "Идентификатор уже использован для другой операции.");
            }
            return rows.getLong(3);
        }
    }

    private long receive(Connection db, JsonNode payload, LocalDate date, String timestamp) throws SQLException {
        String number = payload.path("number").asText("").strip();
        if (!payload.path("number").isTextual() || number.isEmpty() || number.length() > 30
                || number.chars().anyMatch(Character::isISOControl)) {
            throw new Problem(400, "Укажите номер поставки длиной от 1 до 30 символов.");
        }
        LocalDate received;
        try {
            received = LocalDate.parse(payload.path("date").asText(""));
        } catch (DateTimeException invalid) {
            throw new Problem(400, "Укажите дату поставки.");
        }
        if (received.isBefore(EARLIEST_DELIVERY) || received.isAfter(date)) {
            throw new Problem(400, "Дата поставки должна быть не раньше 1 января 2020 года и не позже сегодняшнего дня.");
        }
        JsonNode lines = payload.path("lines");
        if (!lines.isArray() || lines.isEmpty() || lines.size() > 50) {
            throw new Problem(400, "Добавьте от 1 до 50 позиций в поставку.");
        }
        try (var stmt = prepared(db, "SELECT 1 FROM deliveries WHERE number = ?", number);
             var rows = stmt.executeQuery()) {
            if (rows.next()) throw new Problem(409, "Поставка с таким номером уже принята.");
        }
        long id = addDelivery(db, number, received, timestamp);
        for (JsonNode line : lines) {
            int product = integer(line.path("id"), 0, products.size() - 1, "Неизвестный продукт.");
            int quantity = integer(line.path("q"), 1, 9_999_999, "Укажите целое количество от 1 до 9 999 999.");
            int days = integer(line.path("days"), 1, 3650, "Укажите срок хранения от 1 до 3650 дней.");
            addBatch(db, id, product, quantity, received.plusDays(days));
        }
        movement(db, "delivery", "Принята поставка " + number + " · позиций: " + lines.size(), timestamp);
        return id;
    }

    private long checkout(Connection db, JsonNode payload, LocalDate date, String timestamp) throws SQLException {
        JsonNode quantities = payload.path("quantities");
        if (!quantities.isArray() || quantities.size() != drinks.size()) {
            throw new Problem(400, "У заказа неверный состав.");
        }
        int[] portions = new int[drinks.size()];
        // Один продукт может входить в разные напитки, поэтому складываем расход по всему заказу.
        long[] need = new long[products.size()];
        for (Drink drink : drinks) {
            int count = integer(quantities.get(drink.id()), 0, 999, "Допустимо до 999 порций одного напитка.");
            portions[drink.id()] = count;
            for (Ingredient ingredient : drink.recipe()) {
                need[ingredient.productId()] += (long) ingredient.quantity() * count;
            }
        }
        if (Arrays.stream(portions).sum() == 0) throw new Problem(400, "В заказе нет напитков.");

        List<Batch> allBatches = batches(db);
        long[] available = available(allBatches, date);
        List<Missing> missing = new ArrayList<>();
        for (int id = 0; id < need.length; id++) {
            if (need[id] > available[id]) {
                missing.add(new Missing(id, need[id], available[id], 0, available[id], need[id] - available[id]));
            }
        }
        if (!missing.isEmpty()) throw new Problem(409, "Для заказа не хватает ингредиентов.", missing);
        // По правилу FEFO сначала списываем годные партии с ближайшим сроком годности.
        for (Batch batch : allBatches) {
            int product = batch.productId();
            if (batch.expires().isBefore(date) || batch.quantity() == 0 || need[product] == 0) continue;
            long taken = Math.min(batch.quantity(), need[product]);
            execute(db, "UPDATE batches SET balance = balance - ? WHERE id = ?", taken, batch.id());
            need[product] -= taken;
        }
        long id = insert(db, "INSERT INTO orders (created_at) VALUES (?) RETURNING id", timestamp);
        List<String> orderNames = new ArrayList<>();
        for (Drink drink : drinks) {
            int count = portions[drink.id()];
            if (count == 0) continue;
            execute(db, "INSERT INTO order_items VALUES (?, ?, ?)", id, drink.id(), count);
            orderNames.add(drink.name() + " × " + count);
        }
        movement(db, "order", "Заказ № %03d · ".formatted(id) + String.join(", ", orderNames), timestamp);
        return id;
    }

    private long writeOff(Connection db, JsonNode payload, String timestamp) throws SQLException {
        JsonNode batchId = payload.path("batchId");
        if (!batchId.isIntegralNumber() || !batchId.canConvertToLong() || batchId.asLong() < 1) {
            throw new Problem(400, "Укажите партию.");
        }
        long id = batchId.asLong();
        int quantity = integer(payload.path("quantity"), 1, 9_999_999, "Укажите целое количество для списания.");
        int product;
        long balance;
        String delivery;
        try (var stmt = prepared(db, """
                SELECT b.product_id, b.balance, d.number FROM batches b
                JOIN deliveries d ON d.id = b.delivery_id WHERE b.id = ?
                """, id); var rows = stmt.executeQuery()) {
            if (!rows.next()) throw new Problem(404, "Партия не найдена.");
            product = rows.getInt(1);
            balance = rows.getLong(2);
            delivery = rows.getString(3);
        }
        Product item = products.get(product);
        if (quantity > balance) {
            throw new Problem(409, "Остаток партии изменился. Доступно " + balance + " " + item.unit() + ".");
        }
        execute(db, "UPDATE batches SET balance = balance - ? WHERE id = ?", quantity, id);
        movement(db, "writeoff", "Списание · " + item.name() + " · " + quantity + " " + item.unit()
                + " · партия № " + id + " (" + delivery + ")", timestamp);
        return id;
    }

    private static int integer(JsonNode value, int min, int max, String error) {
        if (!value.isIntegralNumber() || !value.canConvertToInt()
                || value.intValue() < min || value.intValue() > max) {
            throw new Problem(400, error);
        }
        return value.intValue();
    }

    private Snapshot snapshot(Connection db, LocalDate date) throws SQLException {
        List<Batch> batches = batches(db);
        long[] stock = available(batches, date);
        List<Integer> stopList = new ArrayList<>();
        List<Offer> offers = new ArrayList<>();
        for (Drink drink : drinks) {
            // Напиток попадает в стоп-лист, если на одну порцию не хватает хотя бы одного ингредиента.
            if (drink.recipe().stream().anyMatch(line -> stock[line.productId()] < line.quantity())) {
                stopList.add(drink.id());
                continue;
            }
            Offer offer = offer(drink, batches, date);
            if (offer != null) offers.add(offer);
        }
        offers.sort(Comparator.comparing(Offer::expires).thenComparing(Offer::quantity, Comparator.reverseOrder())
                .thenComparingInt(Offer::drinkId));
        return new Snapshot(date.toString(), products, drinks, batches.stream().map(Batch::screenRow).toList(),
                deliveries(db), events(db), receipts(db), stopList, offers);
    }

    private Offer offer(Drink drink, List<Batch> batches, LocalDate date) {
        LocalDate limit = date.plusDays(2);
        // Для предложения дня ищем партию, у которой осталось не больше двух дней до конца срока годности.
        for (Batch batch : batches) {
            if (batch.quantity() == 0 || batch.expires().isBefore(date)) continue;
            if (batch.expires().isAfter(limit)) break;
            for (Ingredient ingredient : drink.recipe()) {
                if (ingredient.productId() == batch.productId()) {
                    int used = (int) Math.min(batch.quantity(), ingredient.quantity());
                    return new Offer(drink.id(), batch.productId(), used, batch.expires().toString());
                }
            }
        }
        return null;
    }

    private long[] available(List<Batch> batches, LocalDate date) {
        long[] stock = new long[products.size()];
        for (Batch batch : batches) {
            if (!batch.expires().isBefore(date)) stock[batch.productId()] += batch.quantity();
        }
        return stock;
    }
}

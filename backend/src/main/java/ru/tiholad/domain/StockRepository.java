package ru.tiholad.domain;

import ru.tiholad.dto.Event;
import ru.tiholad.dto.Receipt;
import ru.tiholad.dto.ReceiptItem;

import java.sql.*;
import java.time.LocalDate;
import java.util.*;

public final class StockRepository {
    private StockRepository() {}

    public static List<Batch> batches(Connection db) throws SQLException {
        List<Batch> result = new ArrayList<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery("""
                SELECT b.id, b.product_id, b.balance, b.expires_on, d.number
                FROM batches b JOIN deliveries d ON d.id = b.delivery_id
                ORDER BY b.expires_on, b.id
                """)) {
            while (rows.next()) {
                result.add(new Batch(rows.getLong(1), rows.getInt(2), rows.getLong(3),
                        LocalDate.parse(rows.getString(4)), rows.getString(5)));
            }
        }
        return result;
    }

    public static List<List<Object>> deliveries(Connection db) throws SQLException {
        Map<Long, List<Map<String, Object>>> items = new HashMap<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery("""
                SELECT id, delivery_id, product_id, initial_quantity, expires_on FROM batches ORDER BY id
                """)) {
            while (rows.next()) {
                items.computeIfAbsent(rows.getLong(2), key -> new ArrayList<>()).add(Map.of(
                        "batchId", rows.getLong(1), "id", rows.getInt(3), "q", rows.getInt(4),
                        "expires", rows.getString(5)));
            }
        }
        List<List<Object>> result = new ArrayList<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT id, number, received_on FROM deliveries ORDER BY id DESC")) {
            while (rows.next()) {
                List<Map<String, Object>> lines = items.getOrDefault(rows.getLong(1), List.of());
                result.add(List.of(rows.getString(2), rows.getString(3), lines.size(), lines));
            }
        }
        return result;
    }

    public static List<Event> events(Connection db) throws SQLException {
        List<Event> result = new ArrayList<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT description, created_at FROM movements ORDER BY id DESC")) {
            while (rows.next()) result.add(new Event(rows.getString(1), rows.getString(2)));
        }
        return result;
    }

    public static List<Receipt> receipts(Connection db) throws SQLException {
        Map<Long, List<ReceiptItem>> items = new HashMap<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery("""
                SELECT i.order_id, d.name, d.volume_ml, i.portions
                FROM order_items i JOIN drinks d ON d.id = i.drink_id ORDER BY i.drink_id
                """)) {
            while (rows.next()) {
                items.computeIfAbsent(rows.getLong(1), id -> new ArrayList<>())
                        .add(new ReceiptItem(rows.getString(2), rows.getInt(3), rows.getInt(4)));
            }
        }
        List<Receipt> result = new ArrayList<>();
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery(
                "SELECT id, created_at FROM orders ORDER BY id DESC")) {
            while (rows.next()) {
                long id = rows.getLong(1);
                result.add(new Receipt(id, rows.getString(2), items.get(id)));
            }
        }
        return result;
    }

    public static long addDelivery(Connection db, String number, LocalDate received, String timestamp) throws SQLException {
        return insert(db, "INSERT INTO deliveries (number, received_on, created_at) VALUES (?, ?, ?) RETURNING id",
                number, received.toString(), timestamp);
    }

    public static void addBatch(Connection db, long delivery, int product, int quantity, LocalDate expires) throws SQLException {
        execute(db, """
                INSERT INTO batches (delivery_id, product_id, initial_quantity, balance, expires_on)
                VALUES (?, ?, ?, ?, ?)
                """, delivery, product, quantity, quantity, expires.toString());
    }

    public static void movement(Connection db, String kind, String description, String timestamp) throws SQLException {
        execute(db, "INSERT INTO movements (kind, description, created_at) VALUES (?, ?, ?)", kind, description, timestamp);
    }

    public static PreparedStatement prepared(Connection db, String sql, Object... args) throws SQLException {
        PreparedStatement stmt = db.prepareStatement(sql);
        try {
            for (int i = 0; i < args.length; i++) stmt.setObject(i + 1, args[i]);
            return stmt;
        } catch (SQLException failure) {
            stmt.close();
            throw failure;
        }
    }

    public static void execute(Connection db, String sql, Object... args) throws SQLException {
        try (var stmt = prepared(db, sql, args)) {
            stmt.execute();
        }
    }

    public static long insert(Connection db, String sql, Object... args) throws SQLException {
        try (var stmt = prepared(db, sql, args); var rows = stmt.executeQuery()) {
            if (!rows.next()) throw new SQLException("INSERT returned no ID");
            return rows.getLong(1);
        }
    }
}

package ru.tiholad.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import ru.tiholad.error.Problem;
import ru.tiholad.service.Warehouse;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

public final class WarehouseController implements HttpHandler {
    private static final int MAX_REQUEST_BYTES = 16_384;
    private static final Set<String> MUTATIONS = Set.of("deliveries", "orders", "writeoffs");
    private static final Map<String, String> WEB_TYPES = Map.of(
            "js", "text/javascript; charset=utf-8",
            "css", "text/css; charset=utf-8",
            "png", "image/png",
            "jpg", "image/jpeg"
    );

    private final Warehouse warehouse;
    private final ObjectMapper json;
    private final String renderHost = System.getenv("RENDER_EXTERNAL_HOSTNAME");

    public WarehouseController(Warehouse warehouse, ObjectMapper json) {
        this.warehouse = warehouse;
        this.json = json;
    }

    // В браузер передаём только файлы интерфейса из каталога web внутри JAR.
    private static String contentType(String path) {
        if (path.equals("/") || path.equals("/index.html")) return "text/html; charset=utf-8";
        if (!path.matches("/src/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+[.][a-z]+")) return null;
        return WEB_TYPES.get(path.substring(path.lastIndexOf('.') + 1));
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        try (exchange) {
            try {
                int port = exchange.getLocalAddress().getPort();
                String host = exchange.getRequestHeaders().getFirst("Host");
                boolean localHost = Objects.equals(host, "127.0.0.1:" + port)
                        || Objects.equals(host, "localhost:" + port);
                if (!localHost && !isRenderHost(host)) {
                    throw new Problem(403, "Этот адрес не настроен для приложения.");
                }
                exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
                exchange.getResponseHeaders().set("Referrer-Policy", "no-referrer");
                exchange.getResponseHeaders().set("Cache-Control", "no-store");

                String path = exchange.getRequestURI().getPath();
                String method = exchange.getRequestMethod();
                // Через GET браузер получает данные склада, через POST передаёт поставки, заказы и списания.
                if (path.equals("/api/state")) {
                    requireMethod(exchange, "GET");
                    json(exchange, 200, warehouse.read());
                } else if (path.startsWith("/api/") && MUTATIONS.contains(path.substring(5))) {
                    requireMethod(exchange, "POST");
                    handleMutation(exchange, host, path.substring(5));
                } else if (contentType(path) != null) {
                    requireMethod(exchange, "GET");
                    servePage(exchange, path);
                } else {
                    throw new Problem(404, "Страница не найдена.");
                }
            } catch (Problem failure) {
                json(exchange, failure.status, Map.of("message", failure.getMessage(), "missing", failure.missing));
            } catch (JsonProcessingException failure) {
                json(exchange, 400, Map.of("message", "Некорректный json."));
            } catch (SQLException failure) {
                failure.printStackTrace(System.err);
                json(exchange, 500, Map.of("message", "Ошибка при работе с базой данных."));
            } catch (RuntimeException failure) {
                failure.printStackTrace(System.err);
                json(exchange, 500, Map.of("message", "Внутренняя ошибка приложения."));
            }
        }
    }

    private boolean isRenderHost(String host) {
        return renderHost != null && !renderHost.isBlank() && renderHost.equalsIgnoreCase(host);
    }

    private void handleMutation(HttpExchange exchange, String host, String operation) throws IOException, SQLException {
        var request = exchange.getRequestHeaders();
        String origin = request.getFirst("Origin");
        String expectedOrigin = isRenderHost(host) ? "https://" + renderHost : "http://" + host;
        if (origin != null && !origin.equals(expectedOrigin)) {
            throw new Problem(403, "Операция доступна только из приложения.");
        }
        String media = request.getFirst("Content-Type");
        if (media == null || !media.split(";", 2)[0].strip().toLowerCase(Locale.ROOT).equals("application/json")) {
            throw new Problem(415, "Ожидается запрос application/json.");
        }
        byte[] body = exchange.getRequestBody().readNBytes(MAX_REQUEST_BYTES + 1);
        if (body.length > MAX_REQUEST_BYTES) throw new Problem(413, "Слишком большой запрос.");
        json(exchange, 200, warehouse.change(operation, json.readTree(body)));
    }

    private static void servePage(HttpExchange exchange, String path) throws IOException {
        String resource = path.equals("/") ? "/web/index.html" : "/web" + path;
        exchange.getResponseHeaders().set("Content-Security-Policy",
                "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                        + "img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
        try (var stream = WarehouseController.class.getResourceAsStream(resource)) {
            if (stream == null) throw new Problem(404, "Файл интерфейса не найден.");
            respond(exchange, 200, contentType(path), stream.readAllBytes());
        }
    }

    private static void requireMethod(HttpExchange exchange, String method) {
        if (!exchange.getRequestMethod().equals(method)) {
            exchange.getResponseHeaders().set("Allow", method);
            throw new Problem(405, "Этот метод не поддерживается.");
        }
    }

    private void json(HttpExchange exchange, int status, Object body) throws IOException {
        respond(exchange, status, "application/json; charset=" + StandardCharsets.UTF_8.name(), json.writeValueAsBytes(body));
    }

    private static void respond(HttpExchange exchange, int status, String contentType, byte[] bytes) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
    }
}

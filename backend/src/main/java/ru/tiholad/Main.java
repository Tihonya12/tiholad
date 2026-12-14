package ru.tiholad;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import ru.tiholad.controller.WarehouseController;
import ru.tiholad.service.Warehouse;

import java.awt.Desktop;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.file.Path;

public final class Main {
    private static final ObjectMapper JSON = new ObjectMapper()
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);

    public static void main(String[] args) throws Exception {
        int port = 8080;
        Path database = Path.of("data", "tiholad.sqlite");
        boolean openBrowser = false;
        for (String arg : args) {
            if (arg.startsWith("--port=")) port = Integer.parseInt(arg.substring(7));
            else if (arg.startsWith("--db=")) database = Path.of(arg.substring(5));
            else if (arg.equals("--open")) openBrowser = true;
            else throw new IllegalArgumentException("Неизвестный параметр " + arg);
        }
        Warehouse warehouse = new Warehouse(database, JSON);
        // Один локальный сервер отдаёт файлы сайта и обрабатывает запросы к API.
        String renderHost = System.getenv("RENDER_EXTERNAL_HOSTNAME");
        String bindHost = renderHost == null || renderHost.isBlank() ? "127.0.0.1" : "0.0.0.0";
        HttpServer server = HttpServer.create(new InetSocketAddress(bindHost, port), 0);
        server.createContext("/", new WarehouseController(warehouse, JSON));
        server.start();

        URI address = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
        System.out.println("Тихолад открыт: " + address);
        System.out.println("База данных: " + database.toAbsolutePath().normalize());
        if (openBrowser && Desktop.isDesktopSupported()) {
            try {
                Desktop.getDesktop().browse(address);
            } catch (IOException | UnsupportedOperationException failure) {
                System.out.println("Откройте указанный адрес в браузере.");
            }
        }
    }
}

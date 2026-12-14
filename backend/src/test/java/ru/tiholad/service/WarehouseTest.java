package ru.tiholad.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import ru.tiholad.dto.Snapshot;
import ru.tiholad.error.Problem;

import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class WarehouseTest {
    @TempDir Path temp;
    private final ObjectMapper json = new ObjectMapper();
    private Warehouse warehouse;
    private Snapshot initial;
    private int cocoa;

    @BeforeEach
    void start() throws Exception {
        warehouse = new Warehouse(temp.resolve("test.sqlite"), json);
        initial = warehouse.read();
        cocoa = initial.drinks().stream().filter(d -> d.name().equals("Какао")).findFirst().orElseThrow().id();
    }

    private ObjectNode order(int portions) {
        ObjectNode data = json.createObjectNode().put("requestId", UUID.randomUUID().toString());
        var quantities = data.putArray("quantities");
        initial.drinks().forEach(d -> quantities.add(d.id() == cocoa ? portions : 0));
        return data;
    }

    private List<Long> milk(Snapshot stock) {
        int id = stock.products().stream().filter(p -> p.name().equals("Молоко")).findFirst().orElseThrow().id();
        return stock.lots().stream().filter(row -> row.get(0).equals(id)).map(row -> (Long) row.get(1)).toList();
    }

    @Test
    void twoCocoasUseTheEarliestBatchFirst() throws Exception {
        assertEquals(List.of(250L, 450L), milk(initial));
        var after = warehouse.change("orders", order(2)).state();
        assertEquals(List.of(0L, 200L), milk(after));
        assertTrue(after.stopList().contains(cocoa));
    }

    @Test
    void insufficientMilkLeavesStockUnchanged() throws Exception {
        var problem = assertThrows(Problem.class, () -> warehouse.change("orders", order(3)));
        assertEquals(409, problem.status);
        assertEquals(50, problem.missing.getFirst().deficit());
        assertEquals(initial, warehouse.read());
    }

    @Test
    void retryAfterRestartKeepsOneOrder() throws Exception {
        var data = order(2);
        var first = warehouse.change("orders", data);
        var reopened = new Warehouse(temp.resolve("test.sqlite"), json);
        assertEquals(first, reopened.change("orders", data));
        assertEquals(1, reopened.read().receipts().size());
    }

    @Test
    void deliveryPreservesTwoSeparateBatches() throws Exception {
        warehouse.change("orders", order(2));
        var supply = json.createObjectNode().put("requestId", UUID.randomUUID().toString())
                .put("number", "ТЕСТ-001").put("date", initial.today());
        var lines = supply.putArray("lines");
        lines.addObject().put("id", 0).put("q", 100).put("days", 3);
        lines.addObject().put("id", 0).put("q", 200).put("days", 7);
        var state = warehouse.change("deliveries", supply).state();
        var lots = state.lots().stream().filter(row -> row.get(3).equals("ТЕСТ-001")).toList();
        assertEquals(2, lots.size());
        assertNotEquals(lots.getFirst().get(2), lots.getLast().get(2));
        assertNotEquals(lots.getFirst().get(4), lots.getLast().get(4));
        assertFalse(state.stopList().contains(cocoa));
    }
}

package ru.tiholad.domain;

import java.time.LocalDate;
import java.util.List;

public record Batch(long id, int productId, long quantity, LocalDate expires, String delivery) {
    public List<Object> screenRow() {
        return List.of(productId, quantity, expires.toString(), delivery, id);
    }
}

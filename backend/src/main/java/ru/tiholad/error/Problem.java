package ru.tiholad.error;

import ru.tiholad.dto.Missing;

import java.util.List;

public final class Problem extends RuntimeException {
    public final int status;
    public final List<Missing> missing;

    public Problem(int status, String message) {
        this(status, message, List.of());
    }

    public Problem(int status, String message, List<Missing> missing) {
        super(message);
        this.status = status;
        this.missing = missing;
    }
}

package ru.tiholad.dto;

import java.util.List;

public record Receipt(long id, String createdAt, List<ReceiptItem> items) {}

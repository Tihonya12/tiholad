package ru.tiholad.dto;

import ru.tiholad.domain.Drink;
import ru.tiholad.domain.Product;

import java.util.List;

public record Snapshot(String today, List<Product> products, List<Drink> drinks, List<List<Object>> lots,
                       List<List<Object>> supplies, List<Event> events, List<Receipt> receipts,
                       List<Integer> stopList, List<Offer> recommendations) {}

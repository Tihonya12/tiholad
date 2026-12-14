package ru.tiholad.domain;

import java.util.List;

public record Drink(int id, String name, String category, int volume, List<Ingredient> recipe) {}

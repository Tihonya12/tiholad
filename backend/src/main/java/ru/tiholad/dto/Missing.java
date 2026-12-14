package ru.tiholad.dto;

public record Missing(int id, long required, long onHand, long allocated, long free, long deficit) {}

package com.example.Volumen3D.model;

import java.time.Instant;
import java.util.Map;

public class HistoryEntry {
    private String shape;
    private double volume;
    private Map<String, Double> inputs;
    private Instant timestamp;

    public HistoryEntry() {}

    public HistoryEntry(String shape, double volume, Map<String, Double> inputs) {
        this.shape = shape;
        this.volume = volume;
        this.inputs = inputs;
        this.timestamp = Instant.now();
    }

    public String getShape() { return shape; }
    public double getVolume() { return volume; }
    public Map<String, Double> getInputs() { return inputs; }
    public Instant getTimestamp() { return timestamp; }

    public void setShape(String shape) { this.shape = shape; }
    public void setVolume(double volume) { this.volume = volume; }
    public void setInputs(Map<String, Double> inputs) { this.inputs = inputs; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }
}

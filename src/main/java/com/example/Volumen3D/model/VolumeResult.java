package com.example.Volumen3D.model;

public class VolumeResult {
    private double volume;
    private String steps;
    private Double mass; // nullable

    public VolumeResult() {}

    public VolumeResult(double volume, String steps, Double mass) {
        this.volume = volume;
        this.steps = steps;
        this.mass = mass;
    }

    public double getVolume() { return volume; }
    public void setVolume(double volume) { this.volume = volume; }

    public String getSteps() { return steps; }
    public void setSteps(String steps) { this.steps = steps; }

    public Double getMass() { return mass; }
    public void setMass(Double mass) { this.mass = mass; }
}

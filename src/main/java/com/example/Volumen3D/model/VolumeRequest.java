package com.example.Volumen3D.model;

import java.util.Map;

public class VolumeRequest {
    private String shape; // "cubo", "esfera", "cilindro", "cono", "prisma"
    private Map<String, Double> params; // ej: {"a":1.0} o {"r":0.5,"h":1.2}
    private Double density; // opcional

    public VolumeRequest() {}

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public Map<String, Double> getParams() { return params; }
    public void setParams(Map<String, Double> params) { this.params = params; }

    public Double getDensity() { return density; }
    public void setDensity(Double density) { this.density = density; }
}

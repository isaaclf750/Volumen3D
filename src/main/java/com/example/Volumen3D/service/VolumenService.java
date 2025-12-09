package com.example.Volumen3D.service;

import com.example.Volumen3D.model.HistoryEntry;
import com.example.Volumen3D.model.VolumeRequest;
import com.example.Volumen3D.model.VolumeResult;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class VolumenService {

    private final List<HistoryEntry> history = new CopyOnWriteArrayList<>();

    public VolumeResult compute(VolumeRequest req) {
        String shape = req.getShape();
        Map<String, Double> p = req.getParams() != null ? req.getParams() : Collections.emptyMap();

        double V;
        String steps;

        switch (shape) {
            case "cubo": {
                double a = safe(p.get("a"));
                V = Math.pow(a, 3);
                steps = String.format("V = a³ = %.6f³ = %.6f m³", a, V);
                break;
            }
            case "esfera": {
                double r = safe(p.get("r"));
                V = (4.0/3.0) * Math.PI * Math.pow(r, 3);
                steps = String.format("V = (4/3)·π·r³ = (4/3)π·%.6f³ = %.6f m³", r, V);
                break;
            }
            case "cilindro": {
                double r = safe(p.get("r"));
                double h = safe(p.get("h"));
                V = Math.PI * Math.pow(r, 2) * h;
                steps = String.format("V = π·r²·h = π·%.6f²·%.6f = %.6f m³", r, h, V);
                break;
            }
            case "cono": {
                double r = safe(p.get("r"));
                double h = safe(p.get("h"));
                V = (1.0/3.0) * Math.PI * Math.pow(r, 2) * h;
                steps = String.format("V = (1/3)·π·r²·h = (1/3)π·%.6f²·%.6f = %.6f m³", r, h, V);
                break;
            }
            case "prisma": {
                double a = safe(p.get("a"));
                double b = safe(p.get("b"));
                double h = safe(p.get("h"));
                V = a * b * h;
                steps = String.format("V = a·b·h = %.6f·%.6f·%.6f = %.6f m³", a, b, h, V);
                break;
            }
            default:
                throw new IllegalArgumentException("Figura no soportada: " + shape);
        }

        Double mass = null;
        if (req.getDensity() != null) {
            mass = V * req.getDensity();
        }

        history.add(new HistoryEntry(shape, V, p));
        return new VolumeResult(V, steps, mass);
    }

    private double safe(Double d) {
        if (d == null) return 0.0;
        return d;
    }

    public List<HistoryEntry> getHistory() {
        return Collections.unmodifiableList(new ArrayList<>(history));
    }

    public void clearHistory() {
        history.clear();
    }
}

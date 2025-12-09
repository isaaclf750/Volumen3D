package com.example.Volumen3D.controller;

import com.example.Volumen3D.model.HistoryEntry;
import com.example.Volumen3D.model.VolumeRequest;
import com.example.Volumen3D.model.VolumeResult;
import com.example.Volumen3D.service.VolumenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.ui.Model;

import java.util.List;

@Controller
public class Volumen3DController {

    @Autowired
    private VolumenService service;

    @GetMapping("/")
    public String index(Model model) {
        return "index"; // Thymeleaf template en src/main/resources/templates/index.html
    }

    @PostMapping("/api/calculate")
    @ResponseBody
    public VolumeResult calculate(@RequestBody VolumeRequest req) {
        return service.compute(req);
    }

    @GetMapping("/api/history")
    @ResponseBody
    public List<HistoryEntry> history() {
        return service.getHistory();
    }

    @PostMapping("/api/history/clear")
    @ResponseBody
    public void clearHistory() {
        service.clearHistory();
    }
}


package com.demo.todo.dto;

import java.sql.Timestamp;
import java.util.UUID;

/**
 * 分类DTO
 */
public class CategoryDto {
    private UUID id;
    private String name;
    private String color;
    private String icon;
    private Timestamp createdAt;

    // 默认构造函数
    public CategoryDto() {}

    // 构造函数
    public CategoryDto(UUID id, String name, String color, String icon, Timestamp createdAt) {
        this.id = id;
        this.name = name;
        this.color = color;
        this.icon = icon;
        this.createdAt = createdAt;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }
}
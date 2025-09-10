package com.demo.todo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 创建分类请求
 */
public class CreateCategoryRequest {
    
    @NotBlank(message = "分类名称不能为空")
    @Size(max = 50, message = "分类名称长度不能超过50个字符")
    private String name;
    
    @Size(max = 7, message = "颜色值长度不能超过7个字符")
    private String color;
    
    @Size(max = 50, message = "图标名称长度不能超过50个字符")
    private String icon;

    // 默认构造函数
    public CreateCategoryRequest() {}

    // 构造函数
    public CreateCategoryRequest(String name, String color, String icon) {
        this.name = name;
        this.color = color;
        this.icon = icon;
    }

    // Getters and Setters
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
}
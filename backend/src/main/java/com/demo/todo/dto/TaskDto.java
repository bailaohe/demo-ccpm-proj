package com.demo.todo.dto;

import com.demo.todo.enums.TaskStatus;

import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

/**
 * 任务DTO
 */
public class TaskDto {
    private UUID id;
    private String title;
    private String description;
    private TaskStatus status;
    private Integer priority;
    private CategoryDto category;
    private List<String> tags;
    private Timestamp dueDate;
    private Timestamp createdAt;
    private Timestamp updatedAt;

    // 默认构造函数
    public TaskDto() {}

    // 构造函数
    public TaskDto(UUID id, String title, String description, TaskStatus status, Integer priority, 
                   CategoryDto category, List<String> tags, Timestamp dueDate, 
                   Timestamp createdAt, Timestamp updatedAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.status = status;
        this.priority = priority;
        this.category = category;
        this.tags = tags;
        this.dueDate = dueDate;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
    }

    public Integer getPriority() {
        return priority;
    }

    public void setPriority(Integer priority) {
        this.priority = priority;
    }

    public CategoryDto getCategory() {
        return category;
    }

    public void setCategory(CategoryDto category) {
        this.category = category;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags;
    }

    public Timestamp getDueDate() {
        return dueDate;
    }

    public void setDueDate(Timestamp dueDate) {
        this.dueDate = dueDate;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }

    public Timestamp getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Timestamp updatedAt) {
        this.updatedAt = updatedAt;
    }
}
package com.demo.todo.dto.request;

import com.demo.todo.enums.TaskStatus;
import jakarta.validation.constraints.Size;

import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

/**
 * 更新任务请求
 */
public class UpdateTaskRequest {
    
    @Size(max = 200, message = "任务标题长度不能超过200个字符")
    private String title;
    
    @Size(max = 5000, message = "任务描述长度不能超过5000个字符")
    private String description;
    
    private TaskStatus status;
    
    private Integer priority;
    
    private UUID categoryId;
    
    private List<String> tags;
    
    private Timestamp dueDate;

    // 默认构造函数
    public UpdateTaskRequest() {}

    // Getters and Setters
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

    public UUID getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(UUID categoryId) {
        this.categoryId = categoryId;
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
}
package com.demo.todo.util;

import com.demo.todo.dto.CategoryDto;
import com.demo.todo.dto.TaskDto;
import com.demo.todo.dto.UserDto;
import com.demo.todo.entity.Category;
import com.demo.todo.entity.Task;
import com.demo.todo.entity.User;

/**
 * 实体和DTO转换工具类
 */
public class DtoConverter {

    /**
     * 将User实体转换为UserDto
     */
    public static UserDto toUserDto(User user) {
        if (user == null) {
            return null;
        }
        return new UserDto(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getAvatarUrl(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }

    /**
     * 将Category实体转换为CategoryDto
     */
    public static CategoryDto toCategoryDto(Category category) {
        if (category == null) {
            return null;
        }
        return new CategoryDto(
            category.getId(),
            category.getName(),
            category.getColor(),
            category.getIcon(),
            category.getCreatedAt()
        );
    }

    /**
     * 将Task实体转换为TaskDto
     */
    public static TaskDto toTaskDto(Task task) {
        if (task == null) {
            return null;
        }
        return new TaskDto(
            task.getId(),
            task.getTitle(),
            task.getDescription(),
            task.getStatus(),
            task.getPriority(),
            toCategoryDto(task.getCategory()),
            task.getTags(),
            task.getDueDate(),
            task.getCreatedAt(),
            task.getUpdatedAt()
        );
    }
}
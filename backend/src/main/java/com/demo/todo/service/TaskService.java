package com.demo.todo.service;

import com.demo.todo.dto.TaskDto;
import com.demo.todo.dto.request.CreateTaskRequest;
import com.demo.todo.dto.request.UpdateTaskRequest;
import com.demo.todo.entity.Category;
import com.demo.todo.entity.Task;
import com.demo.todo.entity.User;
import com.demo.todo.enums.TaskStatus;
import com.demo.todo.exception.ResourceNotFoundException;
import com.demo.todo.repository.TaskRepository;
import com.demo.todo.util.DtoConverter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 任务服务
 */
@Service
@Transactional
public class TaskService {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private CategoryService categoryService;

    /**
     * 获取用户的任务（分页）
     */
    @Transactional(readOnly = true)
    public Page<TaskDto> getUserTasks(User user, int page, int size, UUID categoryId, TaskStatus status) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Task> tasks;

        if (categoryId != null) {
            tasks = taskRepository.findByUserAndCategoryId(user, categoryId, pageable);
        } else if (status != null) {
            tasks = taskRepository.findByUserAndStatusOrderByCreatedAtDesc(user, status, pageable);
        } else {
            tasks = taskRepository.findByUserOrderByCreatedAtDesc(user, pageable);
        }

        return tasks.map(DtoConverter::toTaskDto);
    }

    /**
     * 根据ID获取用户的任务
     */
    @Transactional(readOnly = true)
    public Optional<TaskDto> getUserTaskById(User user, UUID taskId) {
        return taskRepository.findByIdAndUser(taskId, user)
                .map(DtoConverter::toTaskDto);
    }

    /**
     * 创建任务
     */
    public TaskDto createTask(User user, CreateTaskRequest request) {
        Task task = new Task();
        task.setUser(user);
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority() != null ? request.getPriority() : 0);
        task.setTags(request.getTags());
        task.setDueDate(request.getDueDate());

        // 设置分类
        if (request.getCategoryId() != null) {
            Optional<Category> category = categoryService.findById(request.getCategoryId());
            if (category.isPresent()) {
                task.setCategory(category.get());
            }
        }

        Task savedTask = taskRepository.save(task);
        return DtoConverter.toTaskDto(savedTask);
    }

    /**
     * 更新任务
     */
    public TaskDto updateTask(User user, UUID taskId, UpdateTaskRequest request) {
        Task task = taskRepository.findByIdAndUser(taskId, user)
                .orElseThrow(ResourceNotFoundException::task);

        // 更新字段
        if (request.getTitle() != null) {
            task.setTitle(request.getTitle());
        }
        if (request.getDescription() != null) {
            task.setDescription(request.getDescription());
        }
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        if (request.getTags() != null) {
            task.setTags(request.getTags());
        }
        if (request.getDueDate() != null) {
            task.setDueDate(request.getDueDate());
        }

        // 更新分类
        if (request.getCategoryId() != null) {
            Optional<Category> category = categoryService.findById(request.getCategoryId());
            if (category.isPresent()) {
                task.setCategory(category.get());
            } else {
                task.setCategory(null);
            }
        }

        Task savedTask = taskRepository.save(task);
        return DtoConverter.toTaskDto(savedTask);
    }

    /**
     * 删除任务
     */
    public void deleteTask(User user, UUID taskId) {
        Task task = taskRepository.findByIdAndUser(taskId, user)
                .orElseThrow(ResourceNotFoundException::task);
        
        taskRepository.delete(task);
    }

    /**
     * 切换任务状态（完成/未完成）
     */
    public TaskDto toggleTaskStatus(User user, UUID taskId) {
        Task task = taskRepository.findByIdAndUser(taskId, user)
                .orElseThrow(ResourceNotFoundException::task);

        // 切换状态
        if (task.getStatus() == TaskStatus.COMPLETED) {
            task.setStatus(TaskStatus.PENDING);
        } else {
            task.setStatus(TaskStatus.COMPLETED);
        }

        Task savedTask = taskRepository.save(task);
        return DtoConverter.toTaskDto(savedTask);
    }

    /**
     * 获取用户任务统计
     */
    @Transactional(readOnly = true)
    public TaskStats getUserTaskStats(User user) {
        long totalTasks = taskRepository.countByUser(user);
        long completedTasks = taskRepository.countByUserAndStatus(user, TaskStatus.COMPLETED);
        long pendingTasks = taskRepository.countByUserAndStatus(user, TaskStatus.PENDING);
        long inProgressTasks = taskRepository.countByUserAndStatus(user, TaskStatus.IN_PROGRESS);

        return new TaskStats(totalTasks, completedTasks, pendingTasks, inProgressTasks);
    }

    /**
     * 获取用户过期任务
     */
    @Transactional(readOnly = true)
    public List<TaskDto> getUserOverdueTasks(User user) {
        return taskRepository.findOverdueTasks(user)
                .stream()
                .map(DtoConverter::toTaskDto)
                .collect(Collectors.toList());
    }

    /**
     * 任务统计内部类
     */
    public static class TaskStats {
        private long totalTasks;
        private long completedTasks;
        private long pendingTasks;
        private long inProgressTasks;

        public TaskStats(long totalTasks, long completedTasks, long pendingTasks, long inProgressTasks) {
            this.totalTasks = totalTasks;
            this.completedTasks = completedTasks;
            this.pendingTasks = pendingTasks;
            this.inProgressTasks = inProgressTasks;
        }

        // Getters
        public long getTotalTasks() { return totalTasks; }
        public long getCompletedTasks() { return completedTasks; }
        public long getPendingTasks() { return pendingTasks; }
        public long getInProgressTasks() { return inProgressTasks; }
    }
}
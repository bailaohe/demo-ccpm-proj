package com.demo.todo.dto.response;

import java.util.List;

/**
 * 同步响应DTO
 */
public class SyncResponse {
    
    /**
     * 数据更新列表
     */
    private List<DataUpdateDto> updates;
    
    /**
     * 冲突列表
     */
    private List<ConflictItemDto> conflicts;
    
    /**
     * 服务端当前时间戳
     */
    private Long serverTime;
    
    /**
     * 本次同步ID
     */
    private String syncId;
    
    /**
     * 是否还有更多数据
     */
    private Boolean hasMore;
    
    /**
     * 下一页页码
     */
    private Integer nextPage;
    
    /**
     * 同步统计
     */
    private SyncStatsDto stats;
    
    // 构造函数
    public SyncResponse() {}
    
    public SyncResponse(List<DataUpdateDto> updates, List<ConflictItemDto> conflicts, 
                       Long serverTime, String syncId) {
        this.updates = updates;
        this.conflicts = conflicts;
        this.serverTime = serverTime;
        this.syncId = syncId;
        this.hasMore = false;
        this.stats = new SyncStatsDto(
            updates != null ? updates.size() : 0,
            conflicts != null ? conflicts.size() : 0,
            0
        );
    }
    
    // Getters and Setters
    public List<DataUpdateDto> getUpdates() {
        return updates;
    }
    
    public void setUpdates(List<DataUpdateDto> updates) {
        this.updates = updates;
    }
    
    public List<ConflictItemDto> getConflicts() {
        return conflicts;
    }
    
    public void setConflicts(List<ConflictItemDto> conflicts) {
        this.conflicts = conflicts;
    }
    
    public Long getServerTime() {
        return serverTime;
    }
    
    public void setServerTime(Long serverTime) {
        this.serverTime = serverTime;
    }
    
    public String getSyncId() {
        return syncId;
    }
    
    public void setSyncId(String syncId) {
        this.syncId = syncId;
    }
    
    public Boolean getHasMore() {
        return hasMore;
    }
    
    public void setHasMore(Boolean hasMore) {
        this.hasMore = hasMore;
    }
    
    public Integer getNextPage() {
        return nextPage;
    }
    
    public void setNextPage(Integer nextPage) {
        this.nextPage = nextPage;
    }
    
    public SyncStatsDto getStats() {
        return stats;
    }
    
    public void setStats(SyncStatsDto stats) {
        this.stats = stats;
    }
}

/**
 * 数据更新DTO
 */
class DataUpdateDto {
    private String id;
    private String type; // task, category
    private String operation; // CREATE, UPDATE, DELETE
    private Object data;
    private Long version;
    private Long timestamp;
    private String userId;
    
    public DataUpdateDto() {}
    
    public DataUpdateDto(String id, String type, String operation, Object data, 
                        Long version, Long timestamp, String userId) {
        this.id = id;
        this.type = type;
        this.operation = operation;
        this.data = data;
        this.version = version;
        this.timestamp = timestamp;
        this.userId = userId;
    }
    
    // Getters and Setters
    public String getId() {
        return id;
    }
    
    public void setId(String id) {
        this.id = id;
    }
    
    public String getType() {
        return type;
    }
    
    public void setType(String type) {
        this.type = type;
    }
    
    public String getOperation() {
        return operation;
    }
    
    public void setOperation(String operation) {
        this.operation = operation;
    }
    
    public Object getData() {
        return data;
    }
    
    public void setData(Object data) {
        this.data = data;
    }
    
    public Long getVersion() {
        return version;
    }
    
    public void setVersion(Long version) {
        this.version = version;
    }
    
    public Long getTimestamp() {
        return timestamp;
    }
    
    public void setTimestamp(Long timestamp) {
        this.timestamp = timestamp;
    }
    
    public String getUserId() {
        return userId;
    }
    
    public void setUserId(String userId) {
        this.userId = userId;
    }
}

/**
 * 冲突项DTO
 */
class ConflictItemDto {
    private String id;
    private String entityType;
    private String entityId;
    private String conflictType;
    private Object localData;
    private Object remoteData;
    private Long localVersion;
    private Long remoteVersion;
    private Long timestamp;
    private String description;
    
    public ConflictItemDto() {}
    
    public ConflictItemDto(String id, String entityType, String entityId, String conflictType,
                          Object localData, Object remoteData, Long localVersion, 
                          Long remoteVersion, Long timestamp, String description) {
        this.id = id;
        this.entityType = entityType;
        this.entityId = entityId;
        this.conflictType = conflictType;
        this.localData = localData;
        this.remoteData = remoteData;
        this.localVersion = localVersion;
        this.remoteVersion = remoteVersion;
        this.timestamp = timestamp;
        this.description = description;
    }
    
    // Getters and Setters
    public String getId() {
        return id;
    }
    
    public void setId(String id) {
        this.id = id;
    }
    
    public String getEntityType() {
        return entityType;
    }
    
    public void setEntityType(String entityType) {
        this.entityType = entityType;
    }
    
    public String getEntityId() {
        return entityId;
    }
    
    public void setEntityId(String entityId) {
        this.entityId = entityId;
    }
    
    public String getConflictType() {
        return conflictType;
    }
    
    public void setConflictType(String conflictType) {
        this.conflictType = conflictType;
    }
    
    public Object getLocalData() {
        return localData;
    }
    
    public void setLocalData(Object localData) {
        this.localData = localData;
    }
    
    public Object getRemoteData() {
        return remoteData;
    }
    
    public void setRemoteData(Object remoteData) {
        this.remoteData = remoteData;
    }
    
    public Long getLocalVersion() {
        return localVersion;
    }
    
    public void setLocalVersion(Long localVersion) {
        this.localVersion = localVersion;
    }
    
    public Long getRemoteVersion() {
        return remoteVersion;
    }
    
    public void setRemoteVersion(Long remoteVersion) {
        this.remoteVersion = remoteVersion;
    }
    
    public Long getTimestamp() {
        return timestamp;
    }
    
    public void setTimestamp(Long timestamp) {
        this.timestamp = timestamp;
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description;
    }
}

/**
 * 同步统计DTO
 */
class SyncStatsDto {
    private Integer updatesCount;
    private Integer conflictsCount;
    private Integer processedOperations;
    
    public SyncStatsDto() {}
    
    public SyncStatsDto(Integer updatesCount, Integer conflictsCount, Integer processedOperations) {
        this.updatesCount = updatesCount;
        this.conflictsCount = conflictsCount;
        this.processedOperations = processedOperations;
    }
    
    // Getters and Setters
    public Integer getUpdatesCount() {
        return updatesCount;
    }
    
    public void setUpdatesCount(Integer updatesCount) {
        this.updatesCount = updatesCount;
    }
    
    public Integer getConflictsCount() {
        return conflictsCount;
    }
    
    public void setConflictsCount(Integer conflictsCount) {
        this.conflictsCount = conflictsCount;
    }
    
    public Integer getProcessedOperations() {
        return processedOperations;
    }
    
    public void setProcessedOperations(Integer processedOperations) {
        this.processedOperations = processedOperations;
    }
}
/**
 * 数据冲突解决器
 */

import type {
  ConflictItem,
  ConflictResolution,
  SyncStrategy,
  ConflictType
} from '@/types/sync'

export class ConflictResolver {
  /**
   * 检测数据冲突
   */
  detectConflicts(localData: any, remoteData: any, entityType: 'task' | 'category'): ConflictItem[] {
    const conflicts: ConflictItem[] = []

    // 检查版本冲突
    if (localData.version !== remoteData.version) {
      const conflict = this.createConflictItem(
        localData,
        remoteData,
        entityType,
        this.determineConflictType(localData, remoteData)
      )
      conflicts.push(conflict)
    }

    return conflicts
  }

  /**
   * 根据策略解决冲突
   */
  async resolveByStrategy(
    conflict: ConflictItem, 
    strategy: SyncStrategy,
    userChoice?: any
  ): Promise<ConflictResolution> {
    const timestamp = Date.now()

    switch (strategy) {
      case SyncStrategy.LAST_WRITE_WINS:
        return this.resolveLastWriteWins(conflict, timestamp)
      
      case SyncStrategy.USER_CHOICE:
        return this.resolveUserChoice(conflict, userChoice, timestamp)
      
      case SyncStrategy.SMART_MERGE:
        return this.resolveSmartMerge(conflict, timestamp)
      
      case SyncStrategy.SERVER_AUTHORITATIVE:
        return this.resolveServerAuthoritative(conflict, timestamp)
      
      default:
        throw new Error(`不支持的冲突解决策略: ${strategy}`)
    }
  }

  /**
   * 合并数据
   */
  mergeData(local: any, remote: any, entityType: 'task' | 'category'): any {
    if (entityType === 'task') {
      return this.mergeTaskData(local, remote)
    } else if (entityType === 'category') {
      return this.mergeCategoryData(local, remote)
    }
    
    throw new Error(`不支持的实体类型: ${entityType}`)
  }

  /**
   * 批量解决冲突
   */
  async resolveBatch(
    conflicts: ConflictItem[],
    strategy: SyncStrategy
  ): Promise<ConflictResolution[]> {
    const resolutions: ConflictResolution[] = []

    for (const conflict of conflicts) {
      try {
        const resolution = await this.resolveByStrategy(conflict, strategy)
        resolutions.push(resolution)
      } catch (error) {
        console.error(`解决冲突失败: ${conflict.id}`, error)
      }
    }

    return resolutions
  }

  /**
   * 验证冲突解决结果
   */
  validateResolution(resolution: ConflictResolution): boolean {
    if (!resolution.conflictId || !resolution.strategy || !resolution.selectedData) {
      return false
    }

    // 验证数据完整性
    if (resolution.strategy === SyncStrategy.SMART_MERGE && !resolution.mergedData) {
      return false
    }

    return true
  }

  /**
   * 获取冲突描述
   */
  getConflictDescription(conflict: ConflictItem): string {
    const entityName = conflict.entityType === 'task' ? '任务' : '分类'
    
    switch (conflict.conflictType) {
      case ConflictType.MODIFY_CONFLICT:
        return `${entityName} "${conflict.localData.title || conflict.localData.name}" 在本地和服务端都被修改`
      
      case ConflictType.DELETE_CONFLICT:
        return `${entityName} "${conflict.localData.title || conflict.localData.name}" 在本地被删除，但服务端被修改`
      
      case ConflictType.CREATE_CONFLICT:
        return `${entityName} "${conflict.localData.title || conflict.localData.name}" 在本地和服务端都被创建`
      
      default:
        return `${entityName}发生未知冲突`
    }
  }

  /**
   * 创建冲突项
   */
  private createConflictItem(
    localData: any,
    remoteData: any,
    entityType: 'task' | 'category',
    conflictType: ConflictType
  ): ConflictItem {
    return {
      id: `conflict_${localData.id}_${Date.now()}`,
      entityType,
      entityId: localData.id,
      conflictType,
      localData,
      remoteData,
      localVersion: localData.version || 0,
      remoteVersion: remoteData.version || 0,
      timestamp: Date.now(),
      description: this.getConflictDescription({
        id: '',
        entityType,
        entityId: localData.id,
        conflictType,
        localData,
        remoteData,
        localVersion: localData.version || 0,
        remoteVersion: remoteData.version || 0,
        timestamp: Date.now(),
        description: ''
      } as ConflictItem)
    }
  }

  /**
   * 确定冲突类型
   */
  private determineConflictType(localData: any, remoteData: any): ConflictType {
    if (localData.deleted && !remoteData.deleted) {
      return ConflictType.DELETE_CONFLICT
    }
    
    if (!localData.deleted && remoteData.deleted) {
      return ConflictType.DELETE_CONFLICT
    }
    
    if (localData.createdAt && remoteData.createdAt) {
      return ConflictType.MODIFY_CONFLICT
    }
    
    return ConflictType.CREATE_CONFLICT
  }

  /**
   * 最后写入获胜策略
   */
  private resolveLastWriteWins(conflict: ConflictItem, timestamp: number): ConflictResolution {
    const localTime = new Date(conflict.localData.updatedAt || conflict.localData.createdAt).getTime()
    const remoteTime = new Date(conflict.remoteData.updatedAt || conflict.remoteData.createdAt).getTime()
    
    const selectedData = localTime > remoteTime ? conflict.localData : conflict.remoteData

    return {
      conflictId: conflict.id,
      strategy: SyncStrategy.LAST_WRITE_WINS,
      selectedData,
      timestamp
    }
  }

  /**
   * 用户选择策略
   */
  private resolveUserChoice(
    conflict: ConflictItem, 
    userChoice: any, 
    timestamp: number
  ): ConflictResolution {
    if (!userChoice) {
      throw new Error('用户选择策略需要提供用户选择的数据')
    }

    return {
      conflictId: conflict.id,
      strategy: SyncStrategy.USER_CHOICE,
      selectedData: userChoice,
      timestamp
    }
  }

  /**
   * 智能合并策略
   */
  private resolveSmartMerge(conflict: ConflictItem, timestamp: number): ConflictResolution {
    const mergedData = this.mergeData(
      conflict.localData,
      conflict.remoteData,
      conflict.entityType
    )

    return {
      conflictId: conflict.id,
      strategy: SyncStrategy.SMART_MERGE,
      selectedData: mergedData,
      mergedData,
      timestamp
    }
  }

  /**
   * 服务端优先策略
   */
  private resolveServerAuthoritative(conflict: ConflictItem, timestamp: number): ConflictResolution {
    return {
      conflictId: conflict.id,
      strategy: SyncStrategy.SERVER_AUTHORITATIVE,
      selectedData: conflict.remoteData,
      timestamp
    }
  }

  /**
   * 合并任务数据
   */
  private mergeTaskData(local: any, remote: any): any {
    // 智能合并逻辑：
    // 1. 使用最新的时间戳字段
    // 2. 合并非冲突的字段
    // 3. 对于冲突字段，使用规则判断

    const merged = { ...remote } // 以远程数据为基础

    // 如果本地标题更新，保留本地标题
    if (local.updatedAt > remote.updatedAt) {
      merged.title = local.title
    }

    // 状态合并：完成状态优先
    if (local.status === 'COMPLETED' || remote.status === 'COMPLETED') {
      merged.status = 'COMPLETED'
      merged.completedAt = local.completedAt || remote.completedAt
    }

    // 优先级取最高值
    merged.priority = Math.max(local.priority || 0, remote.priority || 0)

    // 标签合并（去重）
    if (local.tags && remote.tags) {
      merged.tags = [...new Set([...remote.tags, ...local.tags])]
    } else {
      merged.tags = local.tags || remote.tags
    }

    // 描述合并（如果有一个为空，使用另一个）
    if (!merged.description && local.description) {
      merged.description = local.description
    }

    // 截止日期使用最新的
    if (local.dueDate && (!remote.dueDate || new Date(local.dueDate) > new Date(remote.dueDate))) {
      merged.dueDate = local.dueDate
    }

    // 更新版本号
    merged.version = Math.max(local.version || 0, remote.version || 0) + 1
    merged.updatedAt = new Date().toISOString()

    return merged
  }

  /**
   * 合并分类数据
   */
  private mergeCategoryData(local: any, remote: any): any {
    const merged = { ...remote }

    // 如果本地名称更新，保留本地名称
    if (local.updatedAt > remote.updatedAt) {
      merged.name = local.name
    }

    // 颜色合并：使用本地颜色如果更新
    if (local.color && local.updatedAt > remote.updatedAt) {
      merged.color = local.color
    }

    // 描述合并
    if (!merged.description && local.description) {
      merged.description = local.description
    }

    // 图标合并
    if (local.icon && local.updatedAt > remote.updatedAt) {
      merged.icon = local.icon
    }

    // 更新版本号
    merged.version = Math.max(local.version || 0, remote.version || 0) + 1
    merged.updatedAt = new Date().toISOString()

    return merged
  }
}

// 创建全局实例
export const conflictResolver = new ConflictResolver()
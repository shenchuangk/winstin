/**
 * 懒加载器 - Web版 (优化版)
 * 修复了缓存键设计、集合名解析和数组处理问题
 */
class LazyLoader {
  constructor(dataManager) {
    this.dataManager = dataManager;
    // 使用WeakMap避免内存泄漏
    this.proxyCache = new WeakMap();
    
    // 实体名到集合名的映射表
    this.entityToCollectionMap = {
      bancai: 'bancais',
      dingdan: 'dingdans',
      mupi: 'mupis',
      chanpin: 'chanpins',
      kucun: 'kucuns',
      chanpin_zujian: 'chanpin_zujians',
      dingdan_bancai: 'dingdan_bancais',
      zujian: 'zujians',
      caizhi: 'caizhis',
      dingdan_chanpin: 'dingdan_chanpins',
      user: 'users',
      jinhuo: 'jinhuos'
    };
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.proxyCache = new WeakMap();
  }

  /**
   * 创建数据代理
   * @param {Object} item - 原始数据项
   * @param {string} entityType - 实体类型
   * @returns {Proxy} 代理对象
   */
  createProxy(item, entityType) {
    // 非对象直接返回
    if (!item || typeof item !== 'object') return item;
    
    // 检查是否已有代理
    if (this.proxyCache.has(item)) {
      return this.proxyCache.get(item);
    }

    const proxy = new Proxy(item, {
      get: (target, prop) => {
        // 直接返回基本属性
        if (typeof prop === 'symbol' || 
            prop.startsWith('_') || 
            typeof target[prop] !== 'object') {
          return target[prop];
        }

        const value = target[prop];
        
        // 处理null值
        if (value === null) return null;
        
        // 处理数组关联
        if (Array.isArray(value)) {
          return value.map(relatedItem => 
            this.resolveRelation(relatedItem, prop)
          );
        } 
        // 处理对象关联
        else if (typeof value === 'object') {
          return this.resolveRelation(value, prop);
        }
        
        return value;
      },
      
      set: (target, prop, value) => {
        target[prop] = value;
        return true;
      }
    });

    // 缓存代理对象
    this.proxyCache.set(item, proxy);
    return proxy;
  }

  /**
   * 解析关联对象 
   * @param {Object|string|number} relatedItem - 关联项
   * @param {string} propName - 关联属性名
   * @returns {Object} 解析后的关联对象
   */
  resolveRelation(relatedItem, propName) {
    // 基本类型直接返回
    if (typeof relatedItem !== 'object' || relatedItem === null) {
      return relatedItem;
    }
    
    // 去掉数字后缀 (如 mupi1 → mupi)
    const basePropName = propName.replace(/\d/g, '');
    
    // 获取实体类型
    const entityType = this.entityToCollectionMap[basePropName] 
      ? basePropName 
      : Object.keys(this.entityToCollectionMap).find(
          key => this.entityToCollectionMap[key] === basePropName
        ) || basePropName;

    // 获取集合名
    const collectionName = this.entityToCollectionMap[entityType] || 
                          `${entityType}s`;
    
    // 获取数据集合
    const collection = this.dataManager._rawData[collectionName];
    if (!collection) return relatedItem;

    // 查找完整对象
    const fullItem = collection.find(item => item?.id === relatedItem?.id);
    if (!fullItem) return relatedItem;

    // 返回代理对象
    return this.createProxy(fullItem, entityType);
  }
}

export { LazyLoader };

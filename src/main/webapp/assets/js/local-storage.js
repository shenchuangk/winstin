/**
 * 本地存储工具类
 * 提供对localStorage和sessionStorage的统一访问接口
 */
const LocalStorageUtil = {
    /**
     * 保存数据到localStorage
     * @param {string} key - 存储键名
     * @param {any} value - 要存储的数据
     * @returns {boolean} 存储是否成功
     */
    setItem: function(key, value) {
        try {
            const serializedValue = JSON.stringify(value);
            localStorage.setItem(key, serializedValue);
            return true;
        } catch (error) {
            console.error('localStorage setItem error:', error);
            return false;
        }
    },

    /**
     * 从localStorage获取数据
     * @param {string} key - 存储键名
     * @param {any} defaultValue - 默认值，当数据不存在时返回
     * @returns {any} 存储的数据或默认值
     */
    getItem: function(key, defaultValue = null) {
        try {
            const serializedValue = localStorage.getItem(key);
            if (serializedValue === null) {
                return defaultValue;
            }
            return JSON.parse(serializedValue);
        } catch (error) {
            console.error('localStorage getItem error:', error);
            return defaultValue;
        }
    },

    /**
     * 从localStorage删除数据
     * @param {string} key - 存储键名
     * @returns {boolean} 删除是否成功
     */
    removeItem: function(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('localStorage removeItem error:', error);
            return false;
        }
    },

    /**
     * 清空所有localStorage数据
     * @returns {boolean} 清空是否成功
     */
    clear: function() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('localStorage clear error:', error);
            return false;
        }
    },

    /**
     * 检查localStorage是否可用
     * @returns {boolean} localStorage是否可用
     */
    isAvailable: function() {
        try {
            const testKey = '__localStorage_test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            return false;
        }
    },

    // SessionStorage相关方法
    
    /**
     * 保存数据到sessionStorage
     * @param {string} key - 存储键名
     * @param {any} value - 要存储的数据
     * @returns {boolean} 存储是否成功
     */
    setSessionItem: function(key, value) {
        try {
            const serializedValue = JSON.stringify(value);
            sessionStorage.setItem(key, serializedValue);
            return true;
        } catch (error) {
            console.error('sessionStorage setItem error:', error);
            return false;
        }
    },

    /**
     * 从sessionStorage获取数据
     * @param {string} key - 存储键名
     * @param {any} defaultValue - 默认值，当数据不存在时返回
     * @returns {any} 存储的数据或默认值
     */
    getSessionItem: function(key, defaultValue = null) {
        try {
            const serializedValue = sessionStorage.getItem(key);
            if (serializedValue === null) {
                return defaultValue;
            }
            return JSON.parse(serializedValue);
        } catch (error) {
            console.error('sessionStorage getItem error:', error);
            return defaultValue;
        }
    },

    /**
     * 从sessionStorage删除数据
     * @param {string} key - 存储键名
     * @returns {boolean} 删除是否成功
     */
    removeSessionItem: function(key) {
        try {
            sessionStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('sessionStorage removeItem error:', error);
            return false;
        }
    },

    /**
     * 清空所有sessionStorage数据
     * @returns {boolean} 清空是否成功
     */
    clearSession: function() {
        try {
            sessionStorage.clear();
            return true;
        } catch (error) {
            console.error('sessionStorage clear error:', error);
            return false;
        }
    },

    /**
     * 存储带有过期时间的数据
     * @param {string} key - 存储键名
     * @param {any} value - 要存储的数据
     * @param {number} ttl - 过期时间（毫秒）
     * @returns {boolean} 存储是否成功
     */
    setItemWithExpiry: function(key, value, ttl) {
        const now = new Date();
        const item = {
            value: value,
            expiry: now.getTime() + ttl,
        };
        return this.setItem(key, item);
    },

    /**
     * 获取带过期时间的数据
     * @param {string} key - 存储键名
     * @param {any} defaultValue - 默认值
     * @returns {any} 存储的数据或默认值
     */
    getItemWithExpiry: function(key, defaultValue = null) {
        const item = this.getItem(key);
        
        // 如果数据不存在
        if (item === null) {
            return defaultValue;
        }

        const now = new Date();
        
        // 检查是否过期
        if (now.getTime() > item.expiry) {
            // 过期则删除
            this.removeItem(key);
            return defaultValue;
        }

        return item.value;
    },

    /**
     * 保存用户信息到本地存储
     * @param {object} userInfo - 用户信息对象
     * @returns {boolean} 存储是否成功
     */
    saveUserInfo: function(userInfo) {
        return this.setItem('userInfo', userInfo);
    },

    /**
     * 获取用户信息
     * @returns {object|null} 用户信息对象或null
     */
    getUserInfo: function() {
        return this.getItem('userInfo', null);
    },

    /**
     * 清除用户信息
     * @returns {boolean} 清除是否成功
     */
    clearUserInfo: function() {
        return this.removeItem('userInfo');
    },

    /**
     * 保存令牌到本地存储
     * @param {string} token - 认证令牌
     * @param {number} expiryTime - 过期时间（毫秒）
     * @returns {boolean} 存储是否成功
     */
    saveToken: function(token, expiryTime = null) {
        if (expiryTime) {
            return this.setItemWithExpiry('authToken', token, expiryTime);
        }
        return this.setItem('authToken', token);
    },

    /**
     * 获取认证令牌
     * @returns {string|null} 认证令牌或null
     */
    getToken: function() {
        // 尝试获取带过期时间的令牌
        const token = this.getItemWithExpiry('authToken');
        if (token !== null) {
            return token;
        }
        // 如果没有带过期时间的令牌，尝试获取普通令牌
        return this.getItem('authToken', null);
    },

    /**
     * 清除认证令牌
     * @returns {boolean} 清除是否成功
     */
    clearToken: function() {
        return this.removeItem('authToken');
    }
};

// 导出工具类
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
    module.exports = LocalStorageUtil;
} else {
    window.LocalStorageUtil = LocalStorageUtil;
}
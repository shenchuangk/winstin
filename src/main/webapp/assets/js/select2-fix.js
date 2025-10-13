/**
 * Select2 兼容性修复
 * 解决jQuery 3.2.1与Select2的兼容性问题
 */

// 修复jQuery camelCase无限循环问题
(function($) {
    // 保存原始的camelCase函数
    var originalCamelCase = $.camelCase;
    
    // 重写camelCase函数，添加循环检测
    $.camelCase = function(string) {
        // 防止无限递归
        if (typeof string !== 'string') {
            return string;
        }
        
        // 简单的camelCase实现
        return string.replace(/-([a-z])/g, function(match, letter) {
            return letter.toUpperCase();
        });
    };
    
    // 修复data属性获取
    var originalData = $.fn.data;
    $.fn.data = function(key, value) {
        if (arguments.length === 0) {
            return originalData.call(this);
        }
        
        if (typeof key === 'string' && key.indexOf('-') > -1) {
            key = key.replace(/-([a-z])/g, function(match, letter) {
                return letter.toUpperCase();
            });
        }
        
        return originalData.call(this, key, value);
    };
    
})(jQuery);

// 简化的Select2初始化函数
window.initSelect2Safe = function(selector, options) {
    try {
        var $element = $(selector);
        if ($element.length === 0) return;
        
        // 销毁现有的Select2实例
        if ($element.data('select2')) {
            $element.select2('destroy');
        }
        
        // 默认配置
        var defaultOptions = {
            width: '100%',
            allowClear: true,
            escapeMarkup: function(markup) { return markup; }
        };
        
        // 合并配置
        var finalOptions = $.extend({}, defaultOptions, options || {});
        
        // 初始化Select2
        $element.select2(finalOptions);
        
        return $element;
    } catch (error) {
        console.warn('Select2初始化失败:', selector, error);
        return $(selector);
    }
};
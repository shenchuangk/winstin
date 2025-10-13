// @ts-nocheck

(function ($) {
	
	

	// 增强版顺序加载控制器
	class ScriptLoader {
	    static async loadWithNativeBehavior(paths) {
	        const loadQueue = paths.map(url => ({
	            url: `${url}?v=${Date.now()}`,
	            loaded: false,
	            error: null
	        }));

	        for (const item of loadQueue) {
	            try {
	                await new Promise((resolve, reject) => {
	                    // 创建原生script标签
	                    const script = document.createElement('script');
	                    script.src = item.url;
	                    script.async = false; // 保持顺序执行
	                    
	                    // 事件监听
	                    script.onload = () => {
	                        item.loaded = true;
	                        resolve();
	                    };
	                    
	                    script.onerror = (error) => {
	                        item.error = error;
	                        reject(new Error(`加载失败: ${item.url}`));
	                    };

	                    // 插入DOM
	                    document.head.appendChild(script);
	                });
	            } catch (error) {
	                console.error(`脚本加载中断: ${error.message}`);
	                throw error;
	            }
	        }
	    }
	}

	// 路由配置增强版
	const pathConfig = {
	    '/login.html': [
	  
	        '/js/login.js'
	    ],
	    '/main/Guanli.html': [
	        '/js/main.js',
	       
	        '/main/bootstrap-3.3.7-dist/js/FileSaver.js',
	        '/js/table.js',
	        '/js/guanli.js'
	    ],
	    '/index.html': [
	        '/js/main.js',
	        '/js/index.js'
	       // '/data/ApiSyncStore.js'
	    ],
	    '/main/LuRul.html': [
	        '/js/main.js',
	        '/main/bootstrap-3.3.7-dist/js/FileSaver.js',
	        '/js/table.js',
	        '/js/LuRu.js'
	    ],

	    '/main/tianjia.html': [
	        '/js/main.js',
	        '/main/bootstrap-3.3.7-dist/js/FileSaver.js',
	    
	        '/js/adddengdan.js'
	    ],
	    '/main/test.html': [
	        '/js/main.js',
	        '/main/bootstrap-3.3.7-dist/js/FileSaver.js',
	    
	        '/js/test.js'
	    ],
	    '/main/bancai.html': [
	        '/js/main.js',
	        '/main/bootstrap-3.3.7-dist/js/FileSaver.js',
	        '/js/table.js',
	        '/js/bancai.js'
	    
	    ]
	};

	// 初始化加载流程
	document.addEventListener('DOMContentLoaded', async () => {
	    try {
	        const currentPath = window.location.pathname;
	        const scripts = pathConfig[currentPath] || [];
	        
	        await ScriptLoader.loadWithNativeBehavior(scripts);
	        console.log('所有脚本加载并执行完成');
	    } catch (error) {
	        console.error('关键脚本加载失败:', error);
	        document.body.innerHTML = `
	            <div style="color: red; padding: 20px;">
	                <h2>系统初始化失败</h2>
	                <p>${error.message}</p>
	                <button onclick="location.reload()">重新加载页面</button>
	            </div>
	        `;
	    }
	});
	
	


})(jQuery)




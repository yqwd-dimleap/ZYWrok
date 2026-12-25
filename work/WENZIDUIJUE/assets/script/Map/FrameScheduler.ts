import { _decorator, Component, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('FrameScheduler')
/**
 * 分帧加载脚本需先挂在到宿主节点上调用，否则调用清理方法时报错，因为其继承了Component
 */
export class FrameScheduler extends Component {
    private taskQueue: Array<() => void> = [];
    private isProcessing: boolean = false;
    private currentTaskIndex: number = 0;
    private tasksPerFrame: number = 500; // 每帧处理任务数
    private overcb: Function = null;

    /**
     * 添加分帧处理任务
     * @param task 任务函数
     */
    public addTask(task: () => void): void {
        this.taskQueue.push(task);
    }

    /**
     * 设置加载完成回调
     * @param cb 
     */
    public setOverCB(cb: Function) {
        this.overcb = cb;
    }

    /**
     * 开始分帧处理
     */
    public startProcessing(): void {
        if (this.isProcessing || this.taskQueue.length === 0) {
            return;
        }

        this.isProcessing = true;
        this.currentTaskIndex = 0;
        // console.log(`开始分帧处理，总任务数: ${this.taskQueue.length}`);
        this.processNextFrame();
    }

    /**
     * 处理下一帧任务
     */
    private processNextFrame(): void {
        const startTime = Date.now();
        let processedCount = 0;

        // 单帧内处理任务，控制处理时间
        while (this.currentTaskIndex < this.taskQueue.length &&
            processedCount < this.tasksPerFrame &&
            Date.now() - startTime < 8) { // 每帧最多占用8ms

            try {
                const task = this.taskQueue[this.currentTaskIndex];
                task(); // 执行任务
            } catch (error) {
                console.error(`任务执行失败，索引: ${this.currentTaskIndex}`, error);
            }

            this.currentTaskIndex++;
            processedCount++;
        }

        // 更新进度
        const progress = (this.currentTaskIndex / this.taskQueue.length * 100).toFixed(1);
        console.log(`处理进度: ${progress}%`);

        // 检查是否完成
        if (this.currentTaskIndex < this.taskQueue.length) {
            // 下一帧继续处理
            this.scheduleOnce(() => {
                this.processNextFrame();
            }, 0);
        } else {
            this.completeProcessing();
        }
    }

    /**
     * 完成处理
     */
    private completeProcessing(): void {
        this.isProcessing = false;
        this.taskQueue = []; // 清空任务队列
        this.overcb && this.overcb();
        this.overcb = null;
        // console.log('分帧处理完成！');
    }

    /**
     * 设置每帧处理任务数
     * @param count 任务数量
     */
    public setTasksPerFrame(count: number): void {
        this.tasksPerFrame = Math.max(1, count);
    }

    /**
     * 获取当前状态
     */
    public getStatus(): { isProcessing: boolean; progress: number; totalTasks: number } {
        return {
            isProcessing: this.isProcessing,
            progress: this.currentTaskIndex,
            totalTasks: this.taskQueue.length
        };
    }
}



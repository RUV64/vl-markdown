import { App, Modal, Setting } from 'obsidian';

import { gridMarkup } from './convert';

/** Заголовок мастера сетки. */
export const GRID_TITLE = 'VL Tools: сетка';

/** Мастер сетки: число колонок и содержимое ячеек (по строке на ячейку). */
export class GridModal extends Modal {
    private columns = 2;
    private cells = '';

    constructor(app: App, private readonly onSubmit: (markup: string) => void) {
        super(app);
    }

    onOpen(): void {
        this.titleEl.setText(GRID_TITLE);
        this.contentEl.addClass('vl-tools-modal');

        new Setting(this.contentEl)
            .setName('Число колонок')
            .addText((text) => {
                text.inputEl.type = 'number';
                text.setValue(String(this.columns)).onChange((value) => {
                    this.columns = Math.max(1, Number.parseInt(value, 10) || 1);
                });
            });

        new Setting(this.contentEl)
            .setName('Ячейки')
            .setDesc('По одной на строку; каждая станет grid-item.')
            .addTextArea((area) => {
                area.setValue(this.cells).onChange((value) => {
                    this.cells = value;
                });
                area.inputEl.rows = 6;
                window.setTimeout(() => area.inputEl.focus(), 0);
            });

        new Setting(this.contentEl)
            .addButton((button) => button.setButtonText('Вставить').setCta().onClick(() => this.submit()))
            .addButton((button) => button.setButtonText('Отмена').onClick(() => this.close()));
    }

    private submit(): void {
        const cells = this.cells
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
        this.onSubmit(gridMarkup(cells, this.columns));
        this.close();
    }

    onClose(): void {
        this.contentEl.empty();
    }
}

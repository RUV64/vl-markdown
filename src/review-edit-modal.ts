import { App, Modal, Setting } from "obsidian";

/** Диалог правки текста редакционного примечания (Reading view). */
export class ReviewEditModal extends Modal {
    private value: string;

    constructor(app: App, initial: string, private readonly onSubmit: (note: string) => void) {
        super(app);
        this.value = initial;
    }

    onOpen(): void {
        this.titleEl.setText("VL: примечание");
        new Setting(this.contentEl)
            .setName("Текст")
            .addTextArea((area) => {
                area.setValue(this.value).onChange((value) => {
                    this.value = value;
                });
                area.inputEl.rows = 3;
                window.setTimeout(() => area.inputEl.focus(), 0);
            });
        new Setting(this.contentEl)
            .addButton((button) =>
                button
                    .setButtonText("Сохранить")
                    .setCta()
                    .onClick(() => {
                        this.onSubmit(this.value);
                        this.close();
                    })
            )
            .addButton((button) => button.setButtonText("Отмена").onClick(() => this.close()));
    }

    onClose(): void {
        this.contentEl.empty();
    }
}

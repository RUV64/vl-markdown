import { App, Modal, Setting } from 'obsidian';

import { FrontmatterField, frontmatterMarkup } from './convert';

/** Заголовок мастера frontmatter. */
export const FRONTMATTER_TITLE = 'VL Tools: frontmatter';

/** Предлагаемые поля шапки заметки. */
const FIELDS: { key: string; label: string }[] = [
    { key: 'title', label: 'Заголовок' },
    { key: 'author', label: 'Автор' },
    { key: 'date', label: 'Дата' },
    { key: 'tags', label: 'Теги (через запятую)' },
    { key: 'description', label: 'Описание' },
];

/** Мастер frontmatter: значения по полям; пустые не попадают в шапку. */
export class FrontmatterModal extends Modal {
    private readonly values: Record<string, string> = {};

    constructor(app: App, private readonly onSubmit: (markup: string) => void) {
        super(app);
    }

    onOpen(): void {
        this.titleEl.setText(FRONTMATTER_TITLE);
        this.contentEl.addClass('vl-tools-modal');

        for (const field of FIELDS) {
            new Setting(this.contentEl)
                .setName(field.label)
                .addText((text) =>
                    text.setPlaceholder(field.key).onChange((value) => {
                        this.values[field.key] = value;
                    }),
                );
        }

        new Setting(this.contentEl)
            .addButton((button) => button.setButtonText('Вставить').setCta().onClick(() => this.submit()))
            .addButton((button) => button.setButtonText('Отмена').onClick(() => this.close()));
    }

    private submit(): void {
        const fields: FrontmatterField[] = FIELDS.map((field) => ({
            key: field.key,
            value: this.values[field.key] ?? '',
        }));
        this.onSubmit(frontmatterMarkup(fields));
        this.close();
    }

    onClose(): void {
        this.contentEl.empty();
    }
}

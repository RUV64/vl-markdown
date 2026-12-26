import { App, Modal, setIcon } from 'obsidian';

import { filterInsertables, Insertable, previewText } from './catalog';

/** Заголовок палитры и название команды. */
export const INSERT_PALETTE_TITLE = 'VL Tools: вставка';

/**
 * Палитра вставки: поиск по каталогу (символы и конструкции) с группировкой
 * по категориям, **превью результата** и **звёздочкой избранного**.
 */
export class InsertPaletteModal extends Modal {
    private query = '';
    private listEl!: HTMLElement;

    constructor(
        app: App,
        private readonly items: Insertable[],
        private readonly onPick: (item: Insertable) => void,
        private readonly title: string = INSERT_PALETTE_TITLE,
        private readonly selection = '',
        private readonly favoriteIds: Set<string> = new Set(),
        private readonly onToggleFavorite?: (id: string) => void,
    ) {
        super(app);
    }

    onOpen(): void {
        this.titleEl.setText(this.title);
        this.contentEl.addClass('vl-tools-modal');

        const input = this.contentEl.createEl('input', {
            type: 'search',
            cls: 'vl-tools-search',
            placeholder: 'Поиск: символ или конструкция…',
        });
        input.addEventListener('input', () => {
            this.query = input.value;
            this.render();
        });

        this.listEl = this.contentEl.createDiv({ cls: 'vl-tools-list' });
        this.render();
        window.setTimeout(() => input.focus(), 0);
    }

    private render(): void {
        this.listEl.empty();
        const items = filterInsertables(this.query, this.items);

        if (items.length === 0) {
            this.listEl.createDiv({ cls: 'vl-tools-empty', text: 'Ничего не найдено' });
            return;
        }

        let category = '';
        for (const item of items) {
            if (item.category !== category) {
                category = item.category;
                this.listEl.createDiv({ cls: 'vl-tools-category', text: category });
            }

            const row = this.listEl.createDiv({ cls: 'vl-tools-item' });
            row.createSpan({ cls: 'vl-tools-item-label', text: item.label });
            if (item.hint) {
                row.createSpan({ cls: 'vl-tools-item-hint', text: item.hint });
            }
            row.createSpan({ cls: 'vl-tools-item-preview', text: previewText(item, this.selection) });

            const actionId = `insert:${item.id}`;
            let isFavorite = this.favoriteIds.has(actionId);
            const star = row.createEl('button', { cls: 'vl-tools-item-star' });
            setIcon(star, 'star');
            star.toggleClass('is-favorite', isFavorite);
            star.setAttribute('aria-label', isFavorite ? 'Убрать из избранного' : 'В избранное');
            star.addEventListener('click', (event) => {
                event.stopPropagation();
                isFavorite = !isFavorite;
                star.toggleClass('is-favorite', isFavorite);
                this.onToggleFavorite?.(actionId);
            });

            row.addEventListener('click', () => {
                this.onPick(item);
                this.close();
            });
        }
    }

    onClose(): void {
        this.contentEl.empty();
    }
}

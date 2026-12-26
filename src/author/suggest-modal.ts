import { App, SuggestModal } from "obsidian";

import type { AuthorSuggestion } from "./recognize";

/** Модал выбора VL-действия для выделения. */
export class AuthorSuggestModal extends SuggestModal<AuthorSuggestion> {
    constructor(
        app: App,
        private readonly items: AuthorSuggestion[],
        private readonly onPick: (suggestion: AuthorSuggestion) => void,
    ) {
        super(app);
        this.setPlaceholder("VL: действие для выделения…");
    }

    getSuggestions(query: string): AuthorSuggestion[] {
        const q = query.trim().toLowerCase();
        return q ? this.items.filter((item) => `${item.label} ${item.hint ?? ""}`.toLowerCase().includes(q)) : this.items;
    }

    renderSuggestion(item: AuthorSuggestion, el: HTMLElement): void {
        el.createDiv({ text: item.label });
        if (item.hint) el.createEl("small", { text: item.hint });
    }

    onChooseSuggestion(item: AuthorSuggestion): void {
        this.onPick(item);
    }
}

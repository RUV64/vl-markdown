/**
 * Проходы чтения: саморегистрация конструкций.
 *
 * Исполняемые проходы живут рядом с конструкциями (`constructs/*.ts`) и
 * регистрируются через `defineConstruct`; здесь — только их импорт (единая
 * точка входа), чтобы `reading.ts` подхватил все.
 */

import "./restore-code";
import "./numlist";
import "./fenced-divs";
import "./page-format";
import "./def-lists";
import "./images";
import "./math";
import "./embeds";
import "./attributes";
import "./review";
import "./roles";
import "./footnotes";
import "./directives";
import "./xrefs";
import "./substitutions";
import "./chips";
import "./tables";
import "./table-inline";
import "./page-break";

export {};

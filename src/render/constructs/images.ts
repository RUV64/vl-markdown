/** Картинки: data-URI, атрибуты строчных картинок, alt-подписи. */

import { readEmbed } from "../../vault";
import { applyDataUriImages, applyImageAttributes, applyImageCaptions } from "../images";
import { defineConstruct } from "./define";

defineConstruct({
  id: "data-uri-images",
  order: 70,
  reading: {
    run: (c) => applyDataUriImages(c.el, (name) => readEmbed(c.app, name, c.ctx.sourcePath)),
  },
});

defineConstruct({
  id: "image-attributes",
  order: 80,
  reading: { run: (c) => applyImageAttributes(c.el) },
});

defineConstruct({
  id: "image-captions",
  order: 90,
  reading: { run: (c) => applyImageCaptions(c.el) },
});

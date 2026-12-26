import { Image } from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";

// A picture in the document: selected with a click, moved by dragging it to
// another paragraph, resized from the corner handle, and set left, centred or
// right on the column. Its width and alignment are stored on the node, so both
// survive a reload and the export.
function ImageView({ node, editor, updateAttributes, selected }) {
  const startResize = (event) => {
    event.preventDefault();
    event.stopPropagation();

    // The frame hugs the picture, so it is both what the handle measures and
    // what grows while the corner is dragged.
    const frame = event.currentTarget.parentElement;
    if (!frame) return;

    const startX = event.clientX;
    const startWidth = frame.getBoundingClientRect().width;
    const max = Math.max(160, editor?.view?.dom?.clientWidth || 900);

    const widthAt = (clientX) =>
      Math.max(80, Math.min(max, Math.round(startWidth + (clientX - startX))));

    const move = (moveEvent) => {
      (node.attrs.wrap ? frame.parentElement : frame).style.width = `${widthAt(moveEvent.clientX)}px`;
    };

    const stop = (upEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      updateAttributes({ width: widthAt(upEvent.clientX) });
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const width = node.attrs.width;
  const align = node.attrs.align || "left";
  const wrap = node.attrs.wrap;

  return (
    <NodeViewWrapper
      as="span"
      className="doc-image"
      data-selected={selected ? "true" : "false"}
      style={
        // A wrapped picture stands beside the text instead of on its own line.
        wrap
          ? { float: wrap, width: width ? `${width}px` : "45%", maxWidth: "70%", margin: wrap === "left" ? "4px 18px 8px 0" : "4px 0 8px 18px" }
          : { display: "block", textAlign: align }
      }
    >
      <span
        className="doc-image-frame"
        style={{
          display: "inline-block",
          position: "relative",
          width: width && !wrap ? `${width}px` : "100%",
          maxWidth: "100%",
          verticalAlign: "bottom",
        }}
      >
        <img
          src={node.attrs.src}
          alt={node.attrs.alt || ""}
          style={{ width: "100%", display: "block" }}
          draggable={false}
        />
        {selected && (
          <span
            className="doc-image-handle"
            onPointerDown={startResize}
            role="presentation"
            aria-hidden="true"
          />
        )}
      </span>
    </NodeViewWrapper>
  );
}

const ResizableImage = Image.extend({
  draggable: true,

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const raw = element.getAttribute("width") || element.style.width || "";
          const found = /(\d+)/.exec(String(raw));
          return found ? Number(found[1]) : null;
        },
        renderHTML: (attributes) =>
          attributes.width ? { width: attributes.width, style: `width:${attributes.width}px` } : {},
      },
      align: {
        default: "left",
        parseHTML: (element) => element.getAttribute("data-align") || "left",
        renderHTML: (attributes) => (attributes.align ? { "data-align": attributes.align } : {}),
      },
      wrap: {
        default: null,
        parseHTML: (element) => (["left", "right"].includes(element.getAttribute("data-wrap")) ? element.getAttribute("data-wrap") : null),
        renderHTML: ({ wrap }) => (wrap ? { "data-wrap": wrap } : {}),
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
}).configure({ inline: true, allowBase64: false });

export default ResizableImage;
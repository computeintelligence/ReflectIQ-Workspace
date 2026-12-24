import { Table } from "@tiptap/extension-table";

// A table keeps the design chosen when it was inserted (grid, header, striped,
// minimal) as an attribute, so the page, the preview and the export all paint
// the same table.
const StyledTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableStyle: {
        default: "grid",
        parseHTML: (element) => element.getAttribute("data-style") || "grid",
        renderHTML: (attributes) => ({ "data-style": attributes.tableStyle || "grid" }),
      },
    };
  },
}).configure({ resizable: false, lastColumnResizable: false });

export default StyledTable;
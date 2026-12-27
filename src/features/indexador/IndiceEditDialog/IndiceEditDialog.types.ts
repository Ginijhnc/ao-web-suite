import type { useIndiceEntryEditor } from '@Features/indexador/_hooks/useIndiceEntryEditor';
import type { IndiceSelection } from '@Features/indexador/_hooks/useIndiceSelection';
import type { IndiceEntryField } from '@Helpers/indices';

export type IndiceEditDialogProps = {
	selection: IndiceSelection;
	onClose: () => void;
};

type IndiceEntryEditor = Exclude<
	ReturnType<typeof useIndiceEntryEditor>,
	{ entry: null }
>;

// the part of the editor the inputs read and write
type FieldsEditor = Pick<
	IndiceEntryEditor,
	| 'rows'
	| 'draft'
	| 'errors'
	| 'graficoOptions'
	| 'setField'
	| 'touchField'
>;

export type IndiceEditFieldsProps = {
	editor: FieldsEditor;
};

export type IndiceEditFieldRowProps = {
	row: ReadonlyArray<IndiceEntryField>;
	editor: FieldsEditor;
};

export type IndiceEditFieldProps = {
	field: IndiceEntryField;
	editor: FieldsEditor;
};

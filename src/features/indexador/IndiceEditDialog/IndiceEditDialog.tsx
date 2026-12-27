import { useId, useState } from 'react';
import { AutocompleteField } from '@Components/AutocompleteField';
import { Button } from '@Components/Button';
import { ConfirmationDialog } from '@Components/ConfirmationDialog';
import {
	Dialog,
	DialogBody,
	DialogFooter,
	DialogHeader,
} from '@Components/Dialog';
import {
	INDICE_FIELD_LABELS,
	getIndiceListTitle,
} from '@Constants/indexador';
import { INDEXADOR_MESSAGES } from '@Constants/messages';
import { useIndiceEntryEditor } from '@Features/indexador/_hooks/useIndiceEntryEditor';
import { isDirectionalIndice } from '@Helpers/grh';
import type { IndiceEntryField } from '@Helpers/indices';
import TextField from '@mui/material/TextField';
import { GrhPreview } from '../GrhPreview';
import {
	bodyStyle,
	fieldRowStyle,
	fieldsStyle,
	formStyle,
	helperTextStyle,
	idFieldStyle,
	previewStyle,
	titleStyle,
} from './IndiceEditDialog.styles';
import type {
	IndiceEditDialogProps,
	IndiceEditFieldProps,
	IndiceEditFieldRowProps,
	IndiceEditFieldsProps,
} from './IndiceEditDialog.types';

type InputMode = React.HTMLAttributes<HTMLInputElement>['inputMode'];

/* The mobile keyboard of each field, numeric when not listed. Offsets
   can be negative and a numeric pad may have no minus key, so they get
   the full keyboard. */
const INPUT_MODES: Partial<Record<IndiceEntryField, InputMode>> = {
	velocidad: 'decimal',
	frames: 'text',
	offX: 'text',
	offY: 'text',
	offHeadX: 'text',
	offHeadY: 'text',
};

/**
 * The mobile keyboard for a field. Falls back to the numeric pad,
 * since most fields are whole numbers (Grh ids, sizes, the ID) that
 * can never be negative or have decimals.
 */
const getInputMode = (field: IndiceEntryField): InputMode => {
	return INPUT_MODES[field] ?? 'numeric';
};

/* A blank helper keeps the error line reserved, so an error showing up
   never moves the fields below. The ID can never have an error. */
const getHelperText = (
	field: IndiceEntryField,
	error: string | undefined,
): string | undefined => {
	if (error !== undefined) {
		return error;
	}
	if (field === 'id') {
		return undefined;
	}
	/* a single space, because MUI only renders the helper line for a
	   non-empty text: the line is drawn empty but keeps its height */
	return ' ';
};

const IndiceEditField = ({
	field,
	editor,
}: IndiceEditFieldProps): React.ReactElement => {
	const error = editor.errors[field];
	const label = INDICE_FIELD_LABELS[field];
	const value = editor.draft[field] ?? '';
	const helperText = getHelperText(field, error);

	const handleBlur = () => {
		editor.touchField(field);
	};

	if (field === 'grafico') {
		return (
			<AutocompleteField
				label={label}
				value={value}
				options={editor.graficoOptions}
				error={error !== undefined}
				helperText={helperText}
				onChange={(next) => {
					editor.setField(field, next);
				}}
				onBlur={handleBlur}
			/>
		);
	}

	return (
		<TextField
			size="small"
			className={field === 'id' ? idFieldStyle : undefined}
			label={label}
			value={value}
			disabled={field === 'id'}
			error={error !== undefined}
			helperText={helperText}
			onChange={(event) => {
				editor.setField(field, event.target.value);
			}}
			onBlur={handleBlur}
			slotProps={{
				htmlInput: {
					inputMode: getInputMode(field),
				},
				formHelperText: { className: helperTextStyle },
			}}
		/>
	);
};

const IndiceEditFieldRow = ({
	row,
	editor,
}: IndiceEditFieldRowProps): React.ReactElement => {
	return (
		<div>
			<div className={fieldRowStyle}>
				{row.map((field) => {
					return (
						<IndiceEditField
							key={field}
							field={field}
							editor={editor}
						/>
					);
				})}
			</div>
		</div>
	);
};

const IndiceEditFields = ({
	editor,
}: IndiceEditFieldsProps): React.ReactElement => {
	return (
		<fieldset className={fieldsStyle}>
			{editor.rows.map((row) => {
				return (
					<IndiceEditFieldRow
						key={row.join('-')}
						row={row}
						editor={editor}
					/>
				);
			})}
		</fieldset>
	);
};

/**
 * Edits the values of one índice entry, with a live preview of the
 * changes, and saves them once every value is valid.
 */
export const IndiceEditDialog = ({
	selection,
	onClose,
}: IndiceEditDialogProps): React.ReactElement | null => {
	const editor = useIndiceEntryEditor(selection, onClose);
	const [confirmingDiscard, setConfirmingDiscard] = useState(false);
	const formId = useId();

	if (!editor.entry) {
		return null;
	}

	const title = `Editar índice ${selection.id} (${getIndiceListTitle(selection.indice)})`;

	const handleRequestClose = () => {
		if (!editor.isDirty) {
			onClose();
			return;
		}
		setConfirmingDiscard(true);
	};

	return (
		<Dialog open onClose={handleRequestClose} size="xl">
			<DialogHeader title={title} className={titleStyle} />
			<DialogBody className={bodyStyle}>
				<form
					id={formId}
					className={formStyle}
					onSubmit={(event) => {
						void editor.handleSubmit(event);
					}}
					noValidate
				>
					<section
						className={previewStyle}
						aria-label="Vista previa"
					>
						<GrhPreview
							grhIds={editor.previewGrhIds}
							directional={isDirectionalIndice(
								selection.indice,
							)}
							graficosOverride={editor.graficosOverride}
						/>
					</section>
					<IndiceEditFields editor={editor} />
				</form>
			</DialogBody>
			<DialogFooter>
				<Button
					variant="secondary"
					size="sm"
					onClick={handleRequestClose}
				>
					Cancelar
				</Button>
				<Button
					variant="primary"
					size="sm"
					type="submit"
					form={formId}
					disabled={!editor.isDirty}
					loading={editor.saving}
				>
					Guardar
				</Button>
			</DialogFooter>
			<ConfirmationDialog
				open={confirmingDiscard}
				title="Descartar cambios"
				message={INDEXADOR_MESSAGES.DISCARD_CONFIRM}
				confirmLabel="Descartar"
				onConfirm={onClose}
				onCancel={() => {
					setConfirmingDiscard(false);
				}}
			/>
		</Dialog>
	);
};

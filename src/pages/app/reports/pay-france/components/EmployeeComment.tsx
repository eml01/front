import { MessageFilled, MessageOutlined } from '@ant-design/icons';
import { Button, Input, Popconfirm, Popover, Tooltip, message } from 'antd';
import React, { useEffect, useState } from 'react';
import { saveEmployeeNote } from '../api';

interface Props {
    departmentId: string;
    periodId: number;
    employeeId: number;
    comment?: string | null;
    disabled: boolean;
    onSaved: () => void;
}

/**
 * A free comment carried over to the exported report. Written rarely and read at a glance, so
 * it sits behind an icon rather than holding a column of the table open on every row.
 */
const EmployeeComment: React.FC<Props> = ({ departmentId, periodId, employeeId, comment, disabled, onSaved }) => {
    const [value, setValue] = useState(comment ?? '');
    const [saving, setSaving] = useState(false);
    const [open, setOpen] = useState(false);
    useEffect(() => setValue(comment ?? ''), [comment, departmentId, periodId, employeeId]);

    // Nothing to write and nothing to read: a closed report shows no icon at all.
    if (disabled && !comment) return null;

    const write = async (next: string | null, failure: string) => {
        setSaving(true);
        try {
            await saveEmployeeNote(departmentId, periodId, employeeId, next);
            setOpen(false);
            onSaved();
        } catch {
            message.error(failure);
        } finally {
            setSaving(false);
        }
    };
    const save = () => write(value || null, 'Le commentaire n’a pas été enregistré. Veuillez réessayer.');
    const remove = () => write(null, 'Le commentaire n’a pas été supprimé. Veuillez réessayer.');

    const editor = (
        <div style={{ width: 280 }} onClick={(event) => event.stopPropagation()}>
            <Input.TextArea
                aria-label="Commentaire du salarié"
                value={value}
                maxLength={5000}
                disabled={disabled || saving}
                onChange={(event) => setValue(event.target.value)}
                autoSize={{ minRows: 2, maxRows: 8 }}
            />
            {!disabled && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
                    <Popconfirm
                        title="Supprimer ce commentaire ?"
                        okText="Supprimer"
                        cancelText="Annuler"
                        okButtonProps={{ danger: true }}
                        onConfirm={remove}
                    >
                        {/* Nothing written yet means nothing to remove. */}
                        <Button size="small" danger disabled={!comment || saving}>
                            Supprimer
                        </Button>
                    </Popconfirm>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <Button size="small" onClick={() => { setValue(comment ?? ''); setOpen(false); }}>
                            Annuler
                        </Button>
                        <Button size="small" type="primary" loading={saving} disabled={value === (comment ?? '')} onClick={save}>
                            Enregistrer
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );

    const label = comment ? 'Modifier le commentaire' : 'Ajouter un commentaire';

    return (
        <Popover
            content={editor}
            title={label}
            trigger="click"
            placement="right"
            visible={open}
            onVisibleChange={(next) => { if (!saving) setOpen(next); }}
        >
            <Tooltip title={comment || label}>
                <button
                    type="button"
                    aria-label={label}
                    className={comment ? 'comment-icon has-comment' : 'comment-icon'}
                    onClick={(event) => event.stopPropagation()}
                >
                    {comment ? <MessageFilled /> : <MessageOutlined />}
                </button>
            </Tooltip>
        </Popover>
    );
};

export default EmployeeComment;

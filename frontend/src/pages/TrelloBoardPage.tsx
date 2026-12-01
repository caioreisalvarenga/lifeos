import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
import { useI18n } from '../i18n';
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  GripVertical,
  Kanban,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { boardsService } from '../services/boards';
import { BOARD_COLOR_META, BOARD_COLORS, cn, formatDate, getErrorMessage, toDateInputValue } from '../lib/utils';
import { useBoardsStore } from '../store/boards';
import type { BoardCard, BoardColor, BoardDetail, BoardList } from '../types';

interface CardDraft {
  title: string;
  description: string;
  dueDate: string;
  listId: string;
}

function summarizeBoard(board: BoardDetail) {
  const cardsCount = board.lists.reduce((total, list) => total + list.cards.length, 0);
  return {
    id: board.id,
    title: board.title,
    description: board.description,
    color: board.color,
    createdAt: board.createdAt,
    updatedAt: board.updatedAt,
    listsCount: board.lists.length,
    cardsCount,
  };
}

export function TrelloBoardPage() {
  const { t } = useI18n();
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const upsertBoard = useBoardsStore((state) => state.upsertBoard);
  const removeBoard = useBoardsStore((state) => state.removeBoard);

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [savingBoard, setSavingBoard] = useState(false);

  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [creatingList, setCreatingList] = useState(false);

  const [addingCardListId, setAddingCardListId] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [creatingCard, setCreatingCard] = useState(false);

  const [editingCard, setEditingCard] = useState<BoardCard | null>(null);
  const [cardDraft, setCardDraft] = useState<CardDraft | null>(null);
  const [savingCard, setSavingCard] = useState(false);

  const [pendingDeleteBoard, setPendingDeleteBoard] = useState(false);
  const [pendingDeleteList, setPendingDeleteList] = useState<BoardList | null>(null);
  const [pendingDeleteCard, setPendingDeleteCard] = useState<BoardCard | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [dragOverListId, setDragOverListId] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const loadBoard = useCallback(async () => {
    if (!boardId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await boardsService.get(boardId);
      setBoard(data);
      setTitleDraft(data.title);
      upsertBoard(summarizeBoard(data));
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Could not load the board.'));
    } finally {
      setLoading(false);
    }
  }, [boardId, upsertBoard]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    if (editingTitle) titleInputRef.current?.focus();
  }, [editingTitle]);

  const lists = useMemo(() => board?.lists ?? [], [board]);

  function syncBoard(next: BoardDetail) {
    setBoard(next);
    upsertBoard(summarizeBoard(next));
  }

  async function refreshBoard() {
    if (!boardId) return;
    const data = await boardsService.get(boardId);
    syncBoard(data);
  }

  async function handleSaveBoard(patch: { title?: string; description?: string; color?: BoardColor }) {
    if (!boardId || !board) return;
    setSavingBoard(true);
    setActionError(null);
    try {
      const updated = await boardsService.update(boardId, patch);
      const next: BoardDetail = { ...board, ...updated, lists: board.lists };
      syncBoard(next);
      setEditingTitle(false);
    } catch (saveError) {
      setActionError(getErrorMessage(saveError, 'Could not save the board.'));
    } finally {
      setSavingBoard(false);
    }
  }

  async function handleCreateList() {
    if (!boardId || !board) return;
    const title = newListTitle.trim();
    if (!title) return;
    setCreatingList(true);
    setActionError(null);
    try {
      const list = await boardsService.createList(boardId, { title });
      syncBoard({ ...board, lists: [...board.lists, { ...list, cards: list.cards ?? [] }] });
      setNewListTitle('');
      setAddingList(false);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Could not create the list.'));
    } finally {
      setCreatingList(false);
    }
  }

  async function handleRenameList(list: BoardList, title: string) {
    if (!boardId || !board) return;
    const nextTitle = title.trim();
    if (!nextTitle || nextTitle === list.title) return;
    setActionError(null);
    try {
      const updated = await boardsService.updateList(boardId, list.id, { title: nextTitle });
      syncBoard({
        ...board,
        lists: board.lists.map((item) => (item.id === list.id ? { ...item, ...updated, cards: updated.cards ?? item.cards } : item)),
      });
    } catch (renameError) {
      setActionError(getErrorMessage(renameError, 'Could not rename the list.'));
    }
  }

  async function handleDeleteList() {
    if (!boardId || !board || !pendingDeleteList) return;
    setDeleting(true);
    setActionError(null);
    try {
      await boardsService.removeList(boardId, pendingDeleteList.id);
      syncBoard({ ...board, lists: board.lists.filter((list) => list.id !== pendingDeleteList.id) });
      setPendingDeleteList(null);
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError, 'Could not delete the list.'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateCard(listId: string) {
    if (!boardId || !board) return;
    const title = newCardTitle.trim();
    if (!title) return;
    setCreatingCard(true);
    setActionError(null);
    try {
      const card = await boardsService.createCard(boardId, { title, listId });
      syncBoard({
        ...board,
        lists: board.lists.map((list) =>
          list.id === listId ? { ...list, cards: [...list.cards, card] } : list,
        ),
      });
      setNewCardTitle('');
      setAddingCardListId(null);
    } catch (createError) {
      setActionError(getErrorMessage(createError, 'Could not create the card.'));
    } finally {
      setCreatingCard(false);
    }
  }

  function openCard(card: BoardCard) {
    setEditingCard(card);
    setCardDraft({
      title: card.title,
      description: card.description ?? '',
      dueDate: toDateInputValue(card.dueDate),
      listId: card.listId,
    });
  }

  async function handleSaveCard() {
    if (!boardId || !board || !editingCard || !cardDraft) return;
    const title = cardDraft.title.trim();
    if (!title) return;
    setSavingCard(true);
    setActionError(null);
    try {
      await boardsService.updateCard(boardId, editingCard.id, {
        title,
        description: cardDraft.description.trim(),
        dueDate: cardDraft.dueDate ? new Date(cardDraft.dueDate).toISOString() : null,
        listId: cardDraft.listId,
      });
      await refreshBoard();
      setEditingCard(null);
      setCardDraft(null);
    } catch (saveError) {
      setActionError(getErrorMessage(saveError, 'Could not save the card.'));
    } finally {
      setSavingCard(false);
    }
  }

  async function handleDeleteCard() {
    if (!boardId || !board || !pendingDeleteCard) return;
    setDeleting(true);
    setActionError(null);
    try {
      await boardsService.removeCard(boardId, pendingDeleteCard.id);
      syncBoard({
        ...board,
        lists: board.lists.map((list) => ({
          ...list,
          cards: list.cards.filter((card) => card.id !== pendingDeleteCard.id),
        })),
      });
      if (editingCard?.id === pendingDeleteCard.id) {
        setEditingCard(null);
        setCardDraft(null);
      }
      setPendingDeleteCard(null);
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError, 'Could not delete the card.'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeleteBoard() {
    if (!boardId) return;
    setDeleting(true);
    setActionError(null);
    try {
      await boardsService.remove(boardId);
      removeBoard(boardId);
      navigate('/trello');
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError, 'Could not delete the board.'));
      setDeleting(false);
    }
  }

  function onCardDragStart(event: DragEvent<HTMLElement>, cardId: string) {
    setDragCardId(cardId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', cardId);
  }

  function onListDragOver(event: DragEvent<HTMLElement>, listId: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverListId(listId);
  }

  async function moveCard(cardId: string, targetListId: string, targetPosition?: number) {
    if (!boardId || !board) return;
    const sourceList = board.lists.find((list) => list.cards.some((card) => card.id === cardId));
    const targetList = board.lists.find((list) => list.id === targetListId);
    if (!sourceList || !targetList) return;
    if (sourceList.id === targetListId && targetPosition === undefined) return;

    setActionError(null);
    try {
      await boardsService.updateCard(boardId, cardId, {
        listId: targetListId,
        ...(targetPosition !== undefined ? { position: targetPosition } : {}),
      });
      await refreshBoard();
    } catch (moveError) {
      setActionError(getErrorMessage(moveError, 't('trelloBoard.saveCardError')'));
    }
  }

  async function onListDrop(event: DragEvent<HTMLElement>, listId: string) {
    event.preventDefault();
    const cardId = dragCardId || event.dataTransfer.getData('text/plain');
    setDragOverListId(null);
    setDragCardId(null);
    if (cardId) await moveCard(cardId, listId);
  }

  async function onCardDrop(event: DragEvent<HTMLElement>, targetListId: string, targetCardId: string) {
    event.preventDefault();
    event.stopPropagation();
    const cardId = dragCardId || event.dataTransfer.getData('text/plain');
    setDragOverListId(null);
    setDragCardId(null);
    if (!cardId || !board || cardId === targetCardId) return;
    const targetList = board.lists.find((list) => list.id === targetListId);
    if (!targetList) return;
    const cardsWithoutDragged = targetList.cards.filter((card) => card.id !== cardId);
    const targetIndex = cardsWithoutDragged.findIndex((card) => card.id === targetCardId);
    if (targetIndex < 0) return;
    await moveCard(cardId, targetListId, targetIndex);
  }

  if (loading && !board) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-faint" />
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-600 dark:text-red-400">
          <p>{error || '{t('notFound.boardTitle')}.'}</p>
          <div className="mt-3 flex gap-3">
            <button type="button" onClick={() => void loadBoard()} className="font-medium underline">{t('common.tryAgain')}</button>
            <Link to="/trello" className="font-medium underline">Voltar</Link>
          </div>
        </div>
      </div>
    );
  }

  const color = BOARD_COLOR_META[board.color] ?? BOARD_COLOR_META.indigo;

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col animate-fade-in md:min-h-dvh">
      <div className="border-b border-line px-5 py-5 sm:px-8">
        <div className="mx-auto max-w-[1600px]">
          <Link to="/trello" className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Trello
          </Link>

          <div className="mt-4 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
                <Kanban className="h-3.5 w-3.5" />
                Quadro Kanban
              </div>

              {editingTitle ? (
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    ref={titleInputRef}
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    className="field h-10 max-w-xl text-lg font-semibold"
                    maxLength={120}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleSaveBoard({ title: titleDraft });
                      if (e.key === 'Escape') { setTitleDraft(board.title); setEditingTitle(false); }
                    }}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void handleSaveBoard({ title: titleDraft })} loading={savingBoard}>{t('common.save')}</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setTitleDraft(board.title); setEditingTitle(false); }}>{t('common.cancel')}</Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  className="mt-2 flex max-w-full items-center gap-2 text-left text-3xl font-semibold tracking-[-0.04em] text-ink hover:text-accent"
                  title={t("common.edit")}
                >
                  <span className={cn('h-3 w-3 shrink-0 rounded-full', color.dot)} />
                  <span className="truncate">{board.title}</span>
                  <Pencil className="h-4 w-4 shrink-0 text-faint" />
                </button>
              )}

              <textarea
                value={board.description}
                onChange={(e) => setBoard({ ...board, description: e.target.value })}
                placeholder={t("common.description")}
                className="mt-3 min-h-[44px] w-full max-w-2xl resize-y rounded-lg border border-transparent bg-transparent px-0 py-1 text-sm text-muted outline-none transition-colors placeholder:text-faint hover:border-line hover:px-3 focus:border-line focus:bg-surface focus:px-3"
                rows={2}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void handleSaveBoard({ description: board.description })}
                  loading={savingBoard}
                >
                  {t('common.save')}
                </Button>
                <div className="flex items-center gap-1.5">
                  {BOARD_COLORS.map((item) => {
                    const meta = BOARD_COLOR_META[item];
                    const active = item === board.color;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => void handleSaveBoard({ color: item })}
                        className={cn(
                          'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                          meta.dot,
                          active ? 'border-ink' : 'border-transparent',
                        )}
                        aria-label={`Cor ${meta.label}`}
                        title={meta.label}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="danger" onClick={() => setPendingDeleteBoard(true)}>
                <Trash2 className="h-4 w-4" />
                Delete board
              </Button>
            </div>
          </div>

          {actionError ? (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p className="flex-1">{actionError}</p>
              <button type="button" onClick={() => setActionError(null)} className="text-[11px] font-medium underline">{t('common.close')}</button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-x-auto px-5 py-6 sm:px-8">
        <div className="mx-auto flex min-h-[420px] max-w-[1600px] gap-4 pb-4">
          {lists.map((list) => (
            <section
              key={list.id}
              onDragOver={(event) => onListDragOver(event, list.id)}
              onDragLeave={() => setDragOverListId((current) => (current === list.id ? null : current))}
              onDrop={(event) => void onListDrop(event, list.id)}
              className={cn(
                'flex w-[300px] shrink-0 flex-col rounded-xl border border-line bg-surface/70',
                dragOverListId === list.id && 'border-accent/40 bg-accent/[0.04]',
              )}
            >
              <div className="flex items-center gap-2 border-b border-line px-3 py-3">
                <GripVertical className="h-4 w-4 text-faint" />
                <input
                  defaultValue={list.title}
                  onBlur={(e) => void handleRenameList(list, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink outline-none"
                  aria-label={`{t('common.title')} da lista ${list.title}`}
                />
                <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] tabular-nums text-faint dark:bg-white/10">
                  {list.cards.length}
                </span>
                <button
                  type="button"
                  onClick={() => setPendingDeleteList(list)}
                  className="rounded-md p-1 text-faint hover:bg-red-500/10 hover:text-red-500"
                  aria-label={`Excluir lista ${list.title}`}
                  title="Excluir lista"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex min-h-[120px] flex-1 flex-col gap-2 p-3">
                {list.cards.map((card) => (
                  <article
                    key={card.id}
                    draggable
                    onDragStart={(event) => onCardDragStart(event, card.id)}
                    onDragEnd={() => { setDragCardId(null); setDragOverListId(null); }}
                    onDragOver={(event) => { event.preventDefault(); event.stopPropagation(); setDragOverListId(list.id); }}
                    onDrop={(event) => void onCardDrop(event, list.id, card.id)}
                    className={cn(
                      'cursor-grab rounded-lg border border-line bg-elevated p-3 shadow-sm transition-colors hover:border-faint/40 active:cursor-grabbing',
                      dragCardId === card.id && 'opacity-50',
                    )}
                  >
                    <button type="button" onClick={() => openCard(card)} className="w-full text-left">
                      <p className="text-sm font-medium text-ink">{card.title}</p>
                      {card.description ? (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{card.description}</p>
                      ) : null}
                      {card.dueDate ? (
                        <div className="mt-2 inline-flex items-center gap-1 rounded bg-black/5 px-1.5 py-0.5 text-[10px] text-faint dark:bg-white/10">
                          <CalendarDays className="h-3 w-3" />
                          {formatDate(card.dueDate)}
                        </div>
                      ) : null}
                    </button>
                  </article>
                ))}

                {addingCardListId === list.id ? (
                  <div className="rounded-lg border border-line bg-elevated p-2">
                    <textarea
                      autoFocus
                      value={newCardTitle}
                      onChange={(e) => setNewCardTitle(e.target.value)}
                  placeholder={t("trelloBoard.newCardPlaceholder")}
                      className="field min-h-[72px] resize-y text-sm"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleCreateCard(list.id);
                        }
                        if (e.key === 'Escape') { setAddingCardListId(null); setNewCardTitle(''); }
                      }}
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <Button size="sm" onClick={() => void handleCreateCard(list.id)} loading={creatingCard}>Adicionar</Button>
                      <Button size="sm" variant="ghost" onClick={() => { setAddingCardListId(null); setNewCardTitle(''); }}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setAddingCardListId(list.id); setNewCardTitle(''); }}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted transition-colors hover:bg-line/30 hover:text-ink"
                  >
                    <Plus className="h-4 w-4" />
                    {t('editor.addCard')}
                  </button>
                )}
              </div>
            </section>
          ))}

          <section className="w-[300px] shrink-0">
            {addingList ? (
              <div className="rounded-xl border border-line bg-surface/70 p-3">
                <input
                  autoFocus
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="{t('common.title')} da lista…"
                  className="field h-9 text-sm"
                  maxLength={120}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreateList();
                    if (e.key === 'Escape') { setAddingList(false); setNewListTitle(''); }
                  }}
                />
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" onClick={() => void handleCreateList()} loading={creatingList}>Adicionar lista</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setAddingList(false); setNewListTitle(''); }}>{t('common.cancel')}</Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingList(true)}
                className="flex w-full items-center gap-2 rounded-xl border border-dashed border-line bg-surface/40 px-4 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <Plus className="h-4 w-4" />
                Adicionar lista
              </button>
            )}
          </section>
        </div>

        {lists.length === 0 && !addingList ? (
          <div className="mx-auto mt-4 max-w-[1600px]">
            <EmptyState
              icon={Kanban}
              title="Quadro vazio"
              description={t('trello.emptyDesc')}
              action={<Button size="sm" onClick={() => setAddingList(true)}><Plus className="h-3.5 w-3.5" />Adicionar lista</Button>}
              className="py-14"
            />
          </div>
        ) : null}
      </div>

      <Modal
        open={!!editingCard && !!cardDraft}
        onClose={() => { if (!savingCard) { setEditingCard(null); setCardDraft(null); } }}
        title={t("common.edit")}
        description={t('common.description')}
        footer={
          <>
            <Button variant="danger" onClick={() => editingCard && setPendingDeleteCard(editingCard)} disabled={savingCard}>
              Excluir
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => { setEditingCard(null); setCardDraft(null); }} disabled={savingCard}>{t('common.cancel')}</Button>
            <Button onClick={() => void handleSaveCard()} loading={savingCard}>{t('common.save')}</Button>
          </>
        }
      >
        {cardDraft ? (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t('common.title')}</span>
              <input
                value={cardDraft.title}
                onChange={(e) => setCardDraft({ ...cardDraft, title: e.target.value })}
                className="field h-10"
                maxLength={160}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t('common.description')}</span>
              <textarea
                value={cardDraft.description}
                onChange={(e) => setCardDraft({ ...cardDraft, description: e.target.value })}
                className="field min-h-[120px] resize-y"
                maxLength={4000}
                placeholder={t("common.description")}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">Lista</span>
                <select
                  value={cardDraft.listId}
                  onChange={(e) => setCardDraft({ ...cardDraft, listId: e.target.value })}
                  className="field h-10"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>{list.title}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">Prazo</span>
                <input
                  type="date"
                  value={cardDraft.dueDate}
                  onChange={(e) => setCardDraft({ ...cardDraft, dueDate: e.target.value })}
                  className="field h-10"
                />
              </label>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={pendingDeleteBoard}
        title={t("common.delete")}
        description={t('trello.deleteDesc', { title: board.title })}
        confirmLabel="Delete board"
        danger
        loading={deleting}
        onConfirm={handleDeleteBoard}
        onClose={() => { if (!deleting) setPendingDeleteBoard(false); }}
      />

      <ConfirmDialog
        open={!!pendingDeleteList}
        title="Excluir lista"
        description={pendingDeleteList ? `${t('trelloBoard.deleteList')}: ${pendingDeleteList.title}` : t('trelloBoard.deleteList')}
        confirmLabel="Excluir lista"
        danger
        loading={deleting}
        onConfirm={handleDeleteList}
        onClose={() => { if (!deleting) setPendingDeleteList(null); }}
      />

      <ConfirmDialog
        open={!!pendingDeleteCard}
        title={t("trelloBoard.deleteCard")}
        description={pendingDeleteCard ? `${t('trelloBoard.deleteCard')}: ${pendingDeleteCard.title}` : t('trelloBoard.deleteCard')}
        confirmLabel={t("common.delete")}
        danger
        loading={deleting}
        onConfirm={handleDeleteCard}
        onClose={() => { if (!deleting) setPendingDeleteCard(null); }}
      />
    </div>
  );
}

import { BadRequestException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { RecipeService } from './recipe.service.js';
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

describe('RecipeService', () => {
    const promptText = vi.fn();
    const addMany = vi.fn();
    const findOne = vi.fn();
    const update = vi.fn();
    let service: RecipeService;

    beforeEach(() => {
        promptText.mockReset();
        addMany.mockReset();
        findOne.mockReset();
        update.mockReset();
        service = new RecipeService(
            { findOne, update } as never,
            {} as never,
            { addMany } as never,
            { promptText } as never,
        );
    });

    describe('parse', () => {
        it('cleans up the model output into a draft', async () => {
            promptText.mockResolvedValue({
                title: '  Spaghetti carbonara ',
                servings: 2,
                prep_minutes: 0,
                ingredients: [{ name: ' spaghetti ', amount: '200 g' }, { name: '  ', amount: '1' }, { name: 'ei' }],
                steps: [' Koken ', 'Serveren'],
                tags: ['Pasta', 'pasta', ' Snel '],
            });

            const { data } = await service.parse('x'.repeat(30));

            expect(data).toEqual({
                title: 'Spaghetti carbonara',
                ingredients: [{ name: 'spaghetti', amount: '200 g' }, { name: 'ei', amount: '' }],
                instructions: 'Koken\nServeren',
                servings: 2,
                prep_minutes: null,
                tags: ['pasta', 'snel'],
            });
        });

        it('rejects text without a recipe', async () => {
            promptText.mockResolvedValue({ title: 'Niets', ingredients: [], instructions: '', tags: [] });

            await expect(service.parse('x'.repeat(30))).rejects.toBeInstanceOf(UnprocessableEntityException);
        });

        it('rejects unusable model output', async () => {
            promptText.mockResolvedValue('sorry, geen idee');

            await expect(service.parse('x'.repeat(30))).rejects.toBeInstanceOf(UnprocessableEntityException);
        });
    });

    describe('addToShoppingList', () => {
        const recipe = {
            uuid: 'r1',
            title: 'Carbonara',
            ingredients: [{ name: 'spaghetti', amount: '200 g' }, { name: 'ei', amount: '' }, { name: 'spek', amount: '100 g' }],
        };

        it('adds only the chosen ingredients, with amount and recipe in the note', async () => {
            findOne.mockResolvedValue(recipe);
            addMany.mockResolvedValue({ added: 2, skipped: 0 });

            await service.addToShoppingList('house', 'r1', 'user', [0, 1]);

            expect(addMany).toHaveBeenCalledWith(
                'house',
                [
                    { name: 'spaghetti', notes: '200 g · voor Carbonara' },
                    { name: 'ei', notes: 'voor Carbonara' },
                ],
                'user',
                { action: E_ACTIVITY_ACTION.RECIPE_LISTED, entityUuid: 'r1', payload: { title: 'Carbonara' } },
            );
        });

        it('adds every ingredient when no indexes are given', async () => {
            findOne.mockResolvedValue(recipe);
            addMany.mockResolvedValue({ added: 3, skipped: 0 });

            await service.addToShoppingList('house', 'r1', 'user');

            expect(addMany.mock.calls[0][1]).toHaveLength(3);
        });
    });

    describe('sharing', () => {
        const recipe = { uuid: 'r1', title: 'Pasta', ingredients: [], tags: [], share_token: null, added_by: null };

        it('creates a token once and keeps it on later calls', async () => {
            findOne.mockResolvedValue(recipe);
            const first = await service.share('h1', 'r1');
            const token = first.data.share_token!;
            expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
            expect(update).toHaveBeenCalledWith('r1', { share_token: token });

            update.mockClear();
            findOne.mockResolvedValue({ ...recipe, share_token: token });
            const again = await service.share('h1', 'r1');
            expect(again.data.share_token).toBe(token);
            expect(update).not.toHaveBeenCalled();
        });

        it('revokes the link', async () => {
            findOne.mockResolvedValue({ ...recipe, share_token: 'abc' });
            const result = await service.unshare('h1', 'r1');
            expect(update).toHaveBeenCalledWith('r1', { share_token: null });
            expect(result.data.share_token).toBeNull();
        });

        it('shows a shared recipe without house or author details', async () => {
            findOne.mockResolvedValue({ ...recipe, share_token: 'abc', instructions: 'Koken', source_url: null, servings: 2, prep_minutes: 10, house: { uuid: 'h1' } });
            const result = await service.getShared('abc');
            expect(Object.keys(result.data).sort()).toEqual(['ingredients', 'instructions', 'prep_minutes', 'servings', 'source_url', 'tags', 'title']);
        });

        it('404s on an unknown or oversized token', async () => {
            findOne.mockResolvedValue(null);
            await expect(service.getShared('nope')).rejects.toBeInstanceOf(NotFoundException);
            await expect(service.getShared('x'.repeat(65))).rejects.toBeInstanceOf(NotFoundException);
        });
    });

    describe('parseUrl', () => {
        it('refuses addresses that point inward before fetching anything', async () => {
            await expect(service.parseUrl('http://127.0.0.1/admin')).rejects.toBeInstanceOf(BadRequestException);
        });
    });
});

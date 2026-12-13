import { UnprocessableEntityException } from '@nestjs/common';
import { RecipeService } from './recipe.service.js';
import { E_ACTIVITY_ACTION } from '../../shared/const/enum.js';

describe('RecipeService', () => {
    const promptText = vi.fn();
    const addMany = vi.fn();
    const findOne = vi.fn();
    let service: RecipeService;

    beforeEach(() => {
        promptText.mockReset();
        addMany.mockReset();
        findOne.mockReset();
        service = new RecipeService(
            { findOne } as never,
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
                instructions: ' 1. Koken ',
                tags: ['Pasta', 'pasta', ' Snel '],
            });

            const { data } = await service.parse('x'.repeat(30));

            expect(data).toEqual({
                title: 'Spaghetti carbonara',
                ingredients: [{ name: 'spaghetti', amount: '200 g' }, { name: 'ei', amount: '' }],
                instructions: '1. Koken',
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
});

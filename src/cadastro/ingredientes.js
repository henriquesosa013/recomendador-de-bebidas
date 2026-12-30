// Cadastro por TIPO de ingrediente: "Rutte Dry Gin" e "Tanqueray Gin" caem na regra "gin".
// A primeira regra que combinar vence, então as mais específicas vêm antes.
//
// nome      como a LLM deve chamar o ingrediente, em português
// acucar    gramas por cl (aproximado)     acidez  gramas por cl (aproximado)
// alcool    de 0 a 1 (0.4 = 40%)           amargor de 0 a 3
// sensacoes o que o ingrediente traz       intenso basta uma pitada para ser sentido
const regra = (padrao, nome, valores = {}) => ({
  padrao, nome, acucar: 0, acidez: 0, alcool: 0, amargor: 0, sensacoes: [], intenso: false, ...valores,
});

const REGRAS = [
  // Bitters, sal e temperos
  regra(/chocolate bitters/, 'bitter de chocolate', { alcool: 0.4 }),
  regra(/\bbitters\b/, 'bitter aromático', { alcool: 0.4 }),

  // Destilados com nome de outra coisa: "100% agave tequila" não é xarope de agave.
  // Vêm antes de tudo, e "(?!.*liqueur)" deixa os licores para as regras deles.
  regra(/^(?!.*\bgin\b).*(islay|peated|lagavulin|laphroaig)/, 'uísque turfado', { alcool: 0.43, sensacoes: ['defumada'] }),
  regra(/mezcal/, 'mezcal', { alcool: 0.42, sensacoes: ['defumada'] }),
  regra(/^(?!.*liqueur).*tequila/, 'tequila', { alcool: 0.4 }),
  regra(/cinnamon whisk/, 'uísque com canela', { acucar: 1, alcool: 0.33, sensacoes: ['especiada'] }),
  regra(/honey.*whisk/, 'uísque com mel', { acucar: 1, alcool: 0.35 }),
  regra(/peanut butter whisk/, 'uísque com amendoim', { acucar: 1.5, alcool: 0.35, sensacoes: ['amendoada'] }),
  regra(/^(?!.*liqueur).*(whiske?y|bourbon|red stag)/, 'uísque', { alcool: 0.42 }),
  regra(/^(?!.*(liqueur|sloe|cherry)).*\bgin\b/, 'gin', { alcool: 0.42 }),
  regra(/^(?!.*liqueur).*(vanil).*vodka/, 'vodka de baunilha', { alcool: 0.4, sensacoes: ['abaunilhada'] }),
  regra(/^(?!.*liqueur).*(chocolate).*vodka/, 'vodka de chocolate', { alcool: 0.4, sensacoes: ['chocolate'] }),
  regra(/^(?!.*liqueur).*(pepper).*vodka/, 'vodka de pimenta', { alcool: 0.4, sensacoes: ['picante'] }),
  regra(/^(?!.*liqueur).*(cucumber).*vodka/, 'vodka de pepino', { alcool: 0.4, sensacoes: ['refrescante'] }),
  regra(/^(?!.*liqueur).*(lime|citrus|citroen|grapefruit).*vodka/, 'vodka cítrica', { alcool: 0.4, sensacoes: ['cítrica'] }),
  regra(/^(?!.*liqueur).*(berry|currant|pear|cherry|rhubarb|feijoa|pineapple|watermelon|peach).*vodka|ketel one.*peach/, 'vodka de frutas', { alcool: 0.4, sensacoes: ['frutada'] }),
  regra(/^(?!.*liqueur).*vodka/, 'vodka', { alcool: 0.4 }),
  regra(/^(?!.*liqueur).*pineapple.*\brum\b/, 'rum de abacaxi', { alcool: 0.4, sensacoes: ['tropical'] }),
  regra(/^(?!.*liqueur).*spiced.*\brum\b/, 'rum com especiarias', { alcool: 0.38, sensacoes: ['especiada'] }),
  regra(/eau-de-vie|kirsch/, 'aguardente de fruta', { alcool: 0.4, sensacoes: ['frutada'] }),

  // Outros nomes que enganam
  regra(/cream sherry/, 'jerez doce', { acucar: 1.3, alcool: 0.17 }),
  regra(/vinegar/, 'vinagre', { acidez: 0.5 }),
  regra(/brine|olive juice/, 'salmoura', { sensacoes: ['salgada'], intenso: true }),
  regra(/\bshrub\b/, 'xarope de fruta com vinagre', { acucar: 5, acidez: 0.3, sensacoes: ['frutada'] }),
  regra(/fruit juice or water/, 'suco de fruta', { acucar: 1.1, acidez: 0.08, sensacoes: ['frutada'] }),
  regra(/(rose|blossom) water/, 'água de flores', { sensacoes: ['floral'], intenso: true }),
  regra(/(pumpkin|apple) butter/, 'geleia de frutas', { acucar: 4, sensacoes: ['frutada'] }),
  regra(/peanut butter/, 'pasta de amendoim', { acucar: 0.8, sensacoes: ['cremosa', 'amendoada'] }),
  regra(/\btea\b(?!.*(syrup|liqueur|soda))/, 'chá'),
  regra(/^peach$|^fresh or tinned apricot$/, 'pêssego', { sensacoes: ['frutada'], intenso: true }),
  regra(/^(?!syrup).*maraschino cherries$/, 'cereja', { sensacoes: ['frutada'], intenso: true }),

  regra(/chil+i.*syrup|jalapeno syrup|peppercorn syrup/, 'xarope de pimenta', { acucar: 8, sensacoes: ['picante'] }),
  regra(/chile liqueur/, 'licor de pimenta', { acucar: 2.5, alcool: 0.3, sensacoes: ['picante'] }),
  regra(/hot pepper|hot sauce|tabasco|chil+i|jalapeno/, 'pimenta', { sensacoes: ['picante'], intenso: true }),
  regra(/black pepper/, 'pimenta-do-reino', { sensacoes: ['picante'], intenso: true }),
  regra(/worcestershire/, 'molho inglês', { sensacoes: ['salgada'], intenso: true }),
  regra(/celery salt/, 'sal de aipo', { sensacoes: ['salgada'], intenso: true }),
  regra(/\bsalt\b|saline/, 'sal', { intenso: true }),
  regra(/cinnamon(?!.*(syrup|liqueur|schnapps))/, 'canela', { sensacoes: ['especiada'], intenso: true }),
  regra(/nutmeg/, 'noz-moscada', { sensacoes: ['especiada'], intenso: true }),
  regra(/(cardamom|star anise|clove|pumpkin spice|speculoos).*syrup/, 'xarope de especiarias', { acucar: 8, sensacoes: ['especiada'] }),
  regra(/\bcloves?\b/, 'cravo', { sensacoes: ['especiada'], intenso: true }),
  regra(/cardamom|star anise/, 'especiarias', { sensacoes: ['especiada'], intenso: true }),

  // Açúcares, xaropes e mel
  regra(/sugar-free/, 'adoçante'),
  regra(/passion fruit.*cordial/, 'cordial de maracujá', { acucar: 5, acidez: 0.3, sensacoes: ['tropical', 'frutada'] }),
  regra(/(honey|barenjager|krupnik|glayva).*liqueur/, 'licor de mel', { acucar: 3, alcool: 0.35 }),
  regra(/honey (sugar )?(syrup|water)/, 'mel', { acucar: 8 }),
  regra(/honey(?!.*liqueur)/, 'mel', { acucar: 11 }),
  regra(/agave.*liqueur/, 'licor de agave', { acucar: 2.5, alcool: 0.35 }),
  regra(/agave/, 'agave', { acucar: 7.5 }),
  regra(/maple/, 'xarope de bordo', { acucar: 8 }),
  regra(/orgeat/, 'xarope de amêndoa', { acucar: 7, sensacoes: ['amendoada'] }),
  regra(/grenadine/, 'grenadine', { acucar: 7, sensacoes: ['frutada'] }),
  regra(/lime cordial/, 'cordial de limão', { acucar: 5, acidez: 0.3, sensacoes: ['cítrica'] }),
  regra(/(raspberry|strawberry|framboise).*syrup/, 'xarope de frutas vermelhas', { acucar: 7, sensacoes: ['frutada'] }),
  regra(/passion fruit.*syrup/, 'xarope de maracujá', { acucar: 7, sensacoes: ['tropical', 'frutada'] }),
  regra(/ginger.*syrup/, 'xarope de gengibre', { acucar: 8, sensacoes: ['picante'] }),
  regra(/cinnamon.*syrup/, 'xarope de canela', { acucar: 8, sensacoes: ['especiada'] }),
  regra(/vanilla.*syrup/, 'xarope de baunilha', { acucar: 8, sensacoes: ['abaunilhada'] }),
  regra(/mint.*syrup/, 'xarope de menta', { acucar: 8, sensacoes: ['mentolada'] }),
  regra(/chocolate.*syrup/, 'xarope de chocolate', { acucar: 8, sensacoes: ['chocolate'] }),
  regra(/coffee.*syrup/, 'xarope de café', { acucar: 8, sensacoes: ['café'] }),
  regra(/caramel.*syrup/, 'xarope de caramelo', { acucar: 8 }),
  regra(/(hazelnut|noisette).*syrup/, 'xarope de avelã', { acucar: 8, sensacoes: ['amendoada'] }),
  regra(/(coconut|pineapple|lychee|mango|banana|kiwi|passionfruit).*syrup/, 'xarope de fruta tropical', { acucar: 8, sensacoes: ['tropical', 'frutada'] }),
  regra(/^(?!pamplemousse).*(\brose\b|elderflower|lavender|hibiscus|jasmine|camomile|mimosa).*syrup|elderflower (cordial|presse)/, 'xarope de flores', { acucar: 7, sensacoes: ['floral'] }),
  regra(/(lemon|citric|grapefruit|pamplemousse|yuzu|orange|curacao)\b.*syrup/, 'xarope cítrico', { acucar: 8, sensacoes: ['cítrica'] }),
  regra(/(berry|currant|cassis|cherr|groseille|apple|peach|plum|prune|fig|watermelon|rhubarb|lingon|raisin).*(syrup|cordial)|sirop de fraises/, 'xarope de frutas', { acucar: 8, sensacoes: ['frutada'] }),
  regra(/(rosemary|tarragon|basil|fennel|lemongrass).*syrup/, 'xarope de ervas', { acucar: 8, sensacoes: ['herbal'] }),
  regra(/simple.*syrup/, 'açúcar', { acucar: 6 }),
  regra(/syrup/, 'açúcar', { acucar: 8.5 }),
  regra(/sugar(?! snap)/, 'açúcar', { acucar: 8 }),
  regra(/marmalade|\bjam\b/, 'geleia de frutas', { acucar: 7, sensacoes: ['frutada'] }),

  // Cremosos
  regra(/cream of coconut/, 'creme de coco', { acucar: 6, sensacoes: ['cremosa', 'tropical'] }),
  regra(/coconut water/, 'água de coco', { acucar: 0.4, sensacoes: ['tropical'] }),
  regra(/condensed milk/, 'leite condensado', { acucar: 7, sensacoes: ['cremosa'] }),
  regra(/coconut milk/, 'leite de coco', { acucar: 0.4, sensacoes: ['cremosa', 'tropical'] }),
  regra(/chocolate.*(cream|luxe).*liqueur/, 'licor cremoso de chocolate', { acucar: 2.5, alcool: 0.17, sensacoes: ['cremosa', 'chocolate'] }),
  regra(/yoghurt liqueur|(?<!irish )cream liqueur/, 'licor cremoso', { acucar: 2.5, alcool: 0.17, sensacoes: ['cremosa'] }),
  regra(/(mandarin|sicilian lemon|grape|tea|yuzu|cream) soda|root beer/, 'refrigerante', { acucar: 0.9 }),
  regra(/irish cream/, 'licor de creme irlandês', { acucar: 2, alcool: 0.17, sensacoes: ['cremosa'] }),
  regra(/advocaat/, 'licor de ovos', { acucar: 2.5, alcool: 0.17, sensacoes: ['cremosa'] }),
  regra(/ice-?cream/, 'sorvete', { acucar: 2, sensacoes: ['cremosa'] }),
  regra(/\bcream\b|half-and-half/, 'creme de leite', { acucar: 0.3, sensacoes: ['cremosa'] }),
  regra(/\bmilk\b|yoghurt/, 'leite', { acucar: 0.5, sensacoes: ['cremosa'] }),
  regra(/egg white/, 'clara de ovo', { sensacoes: ['aveludada'], clPorUnidade: 3 }),
  regra(/egg yolk/, 'gema de ovo', { sensacoes: ['cremosa'], clPorUnidade: 1.5 }),
  regra(/\begg\b/, 'ovo', { sensacoes: ['cremosa'], clPorUnidade: 4.5 }),
  regra(/butter(?!scotch|fly)/, 'manteiga', { sensacoes: ['cremosa'] }),

  // Com gás
  regra(/ginger (beer|ale)/, 'refrigerante de gengibre', { acucar: 0.9, sensacoes: ['picante'] }),
  regra(/grapefruit soda/, 'refrigerante de toranja', { acucar: 0.9, sensacoes: ['cítrica'] }),
  regra(/lemon-lime soda|lemonade/, 'refrigerante de limão', { acucar: 0.9, acidez: 0.05, sensacoes: ['cítrica'] }),
  regra(/tonic/, 'água tônica', { acucar: 0.8, amargor: 0.6, sensacoes: ['amarga'] }),
  regra(/\bcola\b/, 'refrigerante de cola', { acucar: 1.05 }),
  regra(/\bsoda\b/, 'água com gás'),
  regra(/champagne|prosecco|\bcava\b|sparkling wine/, 'espumante', { acucar: 0.12, acidez: 0.06, alcool: 0.12 }),
  regra(/lager|\bbeer\b|\bstout\b|\bale\b/, 'cerveja', { acucar: 0.2, alcool: 0.05, amargor: 0.4 }),
  regra(/\bcider\b/, 'sidra', { acucar: 0.3, acidez: 0.05, alcool: 0.05, sensacoes: ['frutada'] }),
  regra(/\bwater\b(?!.*(flower|blossom|rose))/, 'água'),

  // Café e chocolate
  regra(/(coffee|espresso|cafe\b).*liqueur|kahlua|tia maria/, 'licor de café', { acucar: 3.2, alcool: 0.2, sensacoes: ['café'] }),
  regra(/espresso|coffee(?!.*rum)/, 'café', { amargor: 0.3, sensacoes: ['café'] }),
  regra(/creme de cacao|chocolate.*liqueur/, 'licor de cacau', { acucar: 3.5, alcool: 0.25, sensacoes: ['chocolate'] }),
  regra(/chocolate|cocoa/, 'chocolate', { acucar: 4, sensacoes: ['chocolate'] }),

  // Sucos
  regra(/(lemon|lime) juice/, 'limão', { acucar: 0.2, acidez: 0.6, sensacoes: ['cítrica'] }),
  regra(/grapefruit juice/, 'toranja', { acucar: 0.8, acidez: 0.2, sensacoes: ['cítrica'] }),
  regra(/orange juice/, 'suco de laranja', { acucar: 0.9, acidez: 0.09, sensacoes: ['cítrica', 'frutada'] }),
  regra(/pineapple.*liqueur/, 'licor de abacaxi', { acucar: 2.8, alcool: 0.2, sensacoes: ['tropical', 'frutada'] }),
  regra(/pineapple/, 'abacaxi', { acucar: 1.1, acidez: 0.08, sensacoes: ['tropical', 'frutada'] }),
  regra(/cranberry juice/, 'cranberry', { acucar: 1.1, acidez: 0.15, sensacoes: ['frutada'] }),
  regra(/tomato/, 'tomate', { acucar: 0.3, acidez: 0.04 }),
  regra(/apple juice/, 'maçã', { acucar: 1, acidez: 0.05, sensacoes: ['frutada'] }),
  regra(/ginger juice/, 'gengibre', { sensacoes: ['picante'], intenso: true }),
  regra(/clamato/, 'tomate', { acucar: 0.8, acidez: 0.04, sensacoes: ['salgada'] }),
  regra(/(carrot|celery|beetroot|bell pepper|cucumber|aloe vera).*juice|pumpkin puree/, 'suco de vegetais', { acucar: 0.5 }),
  regra(/(yuzu|calamansi|bergamot).*juice/, 'suco cítrico', { acucar: 0.2, acidez: 0.45, sensacoes: ['cítrica'] }),
  regra(/verjuice/, 'suco de uva verde', { acucar: 0.5, acidez: 0.25 }),
  regra(/tangerine/, 'suco de tangerina', { acucar: 0.9, acidez: 0.09, sensacoes: ['cítrica', 'frutada'] }),
  regra(/(passion fruit|mango|guava|lychee|banana|kiwi).*(juice|puree)/, 'suco de fruta tropical', { acucar: 1.2, acidez: 0.12, sensacoes: ['tropical', 'frutada'] }),
  regra(/juice|puree|nectar/, 'suco de fruta', { acucar: 1.1, acidez: 0.08, sensacoes: ['frutada'] }),

  // Ervas e frutas frescas
  regra(/mint (leaves|sprig)/, 'hortelã', { sensacoes: ['mentolada'], intenso: true }),
  regra(/basil/, 'manjericão', { sensacoes: ['herbal'], intenso: true }),
  regra(/rosemary|sage lea|thyme/, 'ervas frescas', { sensacoes: ['herbal'], intenso: true }),
  regra(/cucumber/, 'pepino', { sensacoes: ['refrescante'], intenso: true }),
  regra(/root ginger/, 'gengibre', { sensacoes: ['picante'], intenso: true }),

  // Licores e aperitivos (antes dos destilados: "cherry brandy" é licor)
  regra(/creme de menthe|peppermint/, 'licor de menta', { acucar: 3.5, alcool: 0.22, sensacoes: ['mentolada'] }),
  regra(/red bitter|campari/, 'aperitivo amargo', { acucar: 2.2, alcool: 0.25, amargor: 2.5, sensacoes: ['amarga'] }),
  regra(/bittersweet|aperol/, 'aperitivo de laranja amarga', { acucar: 2.2, alcool: 0.11, amargor: 1.2, sensacoes: ['amarga', 'cítrica'] }),
  regra(/caramel|toffee|butterscotch/, 'licor de caramelo', { acucar: 3, alcool: 0.2 }),
  regra(/pamplemousse|pampelle/, 'licor de toranja', { acucar: 2.5, alcool: 0.18, sensacoes: ['cítrica'] }),
  regra(/italicus|bergamot|acqua bianca/, 'licor de bergamota', { acucar: 2.5, alcool: 0.2, sensacoes: ['cítrica', 'floral'] }),
  regra(/allspice dram|punsch/, 'licor de especiarias', { acucar: 3, alcool: 0.24, sensacoes: ['especiada'] }),
  regra(/branca menta/, 'licor amargo de menta', { acucar: 2.5, alcool: 0.3, amargor: 1.5, sensacoes: ['amarga', 'mentolada'] }),
  regra(/bitter bianco|gran classico|paratudo|rabarbaro|gentian/, 'licor amargo', { acucar: 2, alcool: 0.26, amargor: 2, sensacoes: ['amarga'] }),
  regra(/amaro|cynar|fernet|suze|picon/, 'licor amargo de ervas', { acucar: 1.8, alcool: 0.28, amargor: 2, sensacoes: ['amarga', 'herbal'] }),
  regra(/becherovka|centerba|izarra|kummel|monasterium|chartreuse|benedictine|strega|galliano|jagermeister|drambuie/, 'licor de ervas', { acucar: 2.8, alcool: 0.42, sensacoes: ['herbal'] }),
  regra(/ginger (liqueur|of the indies)|gingerbread liqueur/, 'licor de gengibre', { acucar: 3, alcool: 0.25, sensacoes: ['picante'] }),
  regra(/orange.*liqueur|creole shrubb|chinotto|triple sec|cointreau|curacao|grand marnier|mandarine/, 'licor de laranja', { acucar: 2.5, alcool: 0.4, sensacoes: ['cítrica'] }),
  regra(/limoncello/, 'licor de limão', { acucar: 2.8, alcool: 0.28, sensacoes: ['cítrica'] }),
  regra(/(walnut|noix|pecan|pistachio|macadamia).*liqueur|liqueur de noix/, 'licor de nozes', { acucar: 2.8, alcool: 0.24, sensacoes: ['amendoada'] }),
  regra(/noyaux?|bitter almond|amaretto|hazelnut/, 'licor de amêndoa ou avelã', { acucar: 2.8, alcool: 0.26, sensacoes: ['amendoada'] }),
  regra(/coconut.*(liqueur|rum)/, 'licor de coco', { acucar: 2, alcool: 0.25, sensacoes: ['tropical'] }),
  regra(/passoa|passion fruit liqueur|hpnotiq|pisang|kwai feh|banane|banana.*liqueur|melon (liqueur|schnapps)|lychee/, 'licor de fruta tropical', { acucar: 2.8, alcool: 0.2, sensacoes: ['tropical', 'frutada'] }),
  regra(/mure/, 'licor de amora', { acucar: 4, alcool: 0.16, sensacoes: ['frutada'] }),
  regra(/elderflower|st-germain|violette|parfait amour|rose (petal )?liqueur|yvette|chamomile liqueur/, 'licor de flores', { acucar: 2.5, alcool: 0.2, sensacoes: ['floral'] }),
  regra(/vanilla.*liqueur|licor 43|tuaca/, 'licor de baunilha', { acucar: 3, alcool: 0.31, sensacoes: ['abaunilhada'] }),
  regra(/falernum|pimento dram|cinnamon.*(liqueur|schnapps)/, 'licor de especiarias', { acucar: 3, alcool: 0.2, sensacoes: ['especiada'] }),
  regra(/sambuca|anisette/, 'licor de anis', { acucar: 3.5, alcool: 0.38, sensacoes: ['herbal'] }),
  regra(/absinthe|pastis|pernod/, 'anis', { alcool: 0.5, sensacoes: ['herbal'] }),
  regra(/sloe gin|cassis|framboise|fraise|cherry|maraschino|apricot|peach|peche|apple (schnapps|liqueur)|chambord|myrtille|abricot|mirabelle|poire|(berry|pear|pomegranate|rhubarb\w*|damson).*liqueur/, 'licor de fruta', { acucar: 2.8, alcool: 0.22, sensacoes: ['frutada'] }),

  // Vinhos e vermutes
  regra(/dry vermouth/, 'vermute seco', { acucar: 0.3, acidez: 0.04, alcool: 0.17, sensacoes: ['herbal'] }),
  regra(/vermouth|dubonnet|byrrh/, 'vermute doce', { acucar: 1.5, acidez: 0.04, alcool: 0.16, sensacoes: ['herbal'] }),
  regra(/lillet|americano|kina/, 'vinho aromatizado', { acucar: 0.9, acidez: 0.04, alcool: 0.17, sensacoes: ['herbal'] }),
  regra(/pedro ximenez/, 'jerez doce', { acucar: 4, alcool: 0.16 }),
  regra(/sherry/, 'jerez seco', { acucar: 0.05, acidez: 0.04, alcool: 0.17 }),
  regra(/\bport\b/, 'vinho do Porto', { acucar: 1, acidez: 0.04, alcool: 0.2, sensacoes: ['frutada'] }),
  regra(/red wine/, 'vinho tinto', { acucar: 0.05, acidez: 0.06, alcool: 0.13, sensacoes: ['frutada'] }),
  regra(/ginger wine/, 'vinho de gengibre', { acucar: 1.6, alcool: 0.14, sensacoes: ['picante'] }),
  regra(/dessert wine|muscat/, 'vinho doce', { acucar: 1.2, acidez: 0.06, alcool: 0.13, sensacoes: ['frutada'] }),
  regra(/madeira|marsala/, 'vinho fortificado', { acucar: 0.5, acidez: 0.05, alcool: 0.18 }),
  regra(/\bwine\b/, 'vinho branco', { acucar: 0.1, acidez: 0.07, alcool: 0.12 }),
  regra(/\bsake\b/, 'saquê', { acucar: 0.3, alcool: 0.15 }),

  // Destilados
  regra(/\bscotch\b/, 'uísque', { alcool: 0.42 }),
  regra(/genever/, 'gin', { alcool: 0.42 }),
  regra(/\brums?\b|\brhum\b/, 'rum', { alcool: 0.4 }),
  regra(/cachaca/, 'cachaça', { alcool: 0.4 }),
  regra(/calvados/, 'calvados', { alcool: 0.4 }),
  regra(/pisco/, 'pisco', { alcool: 0.4 }),
  regra(/grappa/, 'grappa', { alcool: 0.4 }),
  regra(/cognac|brandy|armagnac/, 'conhaque', { alcool: 0.4 }),
  regra(/liqueur|schnapps/, 'licor', { acucar: 2.5, alcool: 0.25 }),

  // Frutas inteiras: por último, para não capturar "lime juice" ou "cherry brandy"
  regra(/raspberries/, 'framboesa', { sensacoes: ['frutada'], intenso: true }),
  regra(/strawberries/, 'morango', { sensacoes: ['frutada'], intenso: true }),
  regra(/blackberries/, 'amora', { sensacoes: ['frutada'], intenso: true }),
  regra(/blueberries/, 'mirtilo', { sensacoes: ['frutada'], intenso: true }),
  regra(/passion fruit|mango|banana|kiwi/, 'fruta tropical', { acucar: 1.2, acidez: 0.2, sensacoes: ['tropical', 'frutada'], intenso: true, clPorUnidade: 2 }),
  regra(/^(limes?|lemons?)$/, 'limão', { acucar: 0.2, acidez: 0.6, sensacoes: ['cítrica'], clPorUnidade: 3 }),
  regra(/^oranges?$/, 'laranja', { sensacoes: ['cítrica'], intenso: true }),
  regra(/grapes|watermelon|cherries|\bpear\b|\bapple\b/, 'fruta fresca', { sensacoes: ['frutada'], intenso: true }),
];

// Tira parênteses, acentos e maiúsculas: "Crème de Mûre (18%)" vira "creme de mure".
function normalizar(nome) {
  return nome
    .replace(/\s*\([^)]*\)+/g, '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function buscarNoCadastro(nome) {
  const normalizado = normalizar(nome);
  return REGRAS.find((r) => r.padrao.test(normalizado)) ?? null;
}

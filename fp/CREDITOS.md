# Créditos dos modelos em primeira pessoa

Os arquivos GLB vieram do projeto [mini-cry](https://github.com/vvanghelue/mini-cry/pull/2), que os converteu a partir das fontes abaixo. Aqui as texturas foram reduzidas.

- arms_military.glb: braços do avatar Military_Male_03, Microsoft Rocketbox Avatar Library, licença MIT (aviso abaixo).
- pistol.glb: Service Pistol, Mateusz Sadek (Poly Haven), CC0. https://polyhaven.com/a/service_pistol
- sniper.glb: Bolt Action Rifle 7.62, Mateusz Sadek (Poly Haven), CC0. https://polyhaven.com/a/bolt_action_rifle_7_62
- rifle_ak.glb: AKM, LonesomeDucky, CC0. https://opengameart.org/content/akm
- smg.glb e shotgun.glb: 3D Model Haven gun pack, Rajil Jose Macatangay, CC0. https://archive.org/details/gun_models.7z
- rpg.glb: "RPG-7", Tactical_Gamer, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), adaptado: escala, rotação e texturas. https://sketchfab.com/3d-models/rpg-7-01c0fa7bb9e0439cac27264b3119a3fd
- lancador.glb: lança-granadas próprio, modelado por código em ferramentas/pecas/lancador.py. Substitui o rpg.glb na versão do portal, que não leva nome de arma real.
- portal/fp/lancador.glb: lança-granadas de tambor próprio, modelado por código em ferramentas/pecas/lancador2.py. Entra no lugar do lancador.glb no portal.
- portal/locais: os três locais refeitos para o portal com as mesmas texturas do ambientCG. gasto.jpg (manchas, grão e trincas) sai de ferramentas/locais/gasto.py; cartazes, pinturas, plantas e papéis, de ferramentas/locais/scenes.py. Tudo feito para este jogo; nomes e cartazes são inventados.
- m2/AR_1.glb, m2/AR_3.glb, m2/Pistol_2.glb, m2/SMG_2.glb, m2/Sniper_1.glb, m2/Grenade_1.glb e m2/Grenade.glb: pacote Modular Sci Fi Guns (nov. 2021), Quaternius, CC0 1.0. https://quaternius.com
- m2/tita.glb, m2/granadeiro.glb e m2/elite.glb: armaduras próprias do Arena AR, modeladas por código em ferramentas/pecas/pecas.py.

## Microsoft Rocketbox: MIT License

Também vêm do Microsoft Rocketbox os inimigos (m2/soldado.glb): avatar Military_Male_04 e animações de andar e correr, com farda recolorida, rosto coberto e insígnias removidas.

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Locais de combate (locais/)

Texturas de ambientCG (https://ambientcg.com), CC0 1.0: Asphalt031, Bricks085, Bricks097, Concrete034, Concrete036, CorrugatedSteel005, CorrugatedSteel009, Facade018A, MetalPlates004, MetalPlates008, PaintedPlaster006, PaintedPlaster017, PavingStones150, Planks039, Plaster007. Baixadas de https://github.com/null3d-engine/sample-assets, reduzidas e com a sombra de contato somada à cor.

Peças, sinalização, placas de néon, janelas acesas (t/janelas.jpg) e luz pré-calculada: feitas para este jogo. Os nomes nas placas são inventados.

## Sons (sons/sons.wav)

Gravações com licença CC0 1.0, cortadas, encorpadas para alto-falante de celular e reunidas em um arquivo por `ferramentas/sons/monta.py`.

| Som no jogo | Gravação | Autor e página de origem |
| --- | --- | --- |
| Pistola | Walther PPQ 9 mm | [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), Ben Jaszczak, Brian Nelson, Kevin Heras e Matthew Nanney |
| SMG | Carl Gustav M45 9 mm | mesma biblioteca |
| Rifle | AK-47 | mesma biblioteca |
| Escopeta | Benelli Nova calibre 12 | mesma biblioteca |
| Precisão | Tikka .30-06, de ferrolho | mesma biblioteca |
| Bomba da escopeta e cartucho | Rack, Shell in Chamber | [Shotgun Reload Sound Effects](https://opengameart.org/content/shotgun-reload-sound-effects) |
| Recarga | assaultriflereload1, gunreload1 | [Gun reload sounds](https://opengameart.org/content/gun-reload-sounds) |
| Explosão | cannon_02, bang_03, bang_09, fw_06 | [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx) |
| Lança-granadas | shot_01 do mesmo pacote, com ronco sintético | idem |
| Passos | Stone | [Fantozzi's Footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone), Fantozzi, enviado por qubodup, com tilintar de [Footsteps (Leather, Cloth, Armor)](https://opengameart.org/content/footsteps-leather-cloth-armor), na opção CC0 |
| Cápsula, parede, corpo, cabeça, placa e capacete | impactMetal_light, impactMining, impactPunch_medium, impactPlate_light, impactPlate_medium, impactMetal_medium | [Impact Sounds](https://kenney.nl/assets/impact-sounds), Kenney |

De onde os arquivos foram baixados em 22/12/2026, porque os sites de origem não abriam no ambiente de trabalho:

- github.com/mrellcrane/smokeem, `b984caf`, `src/audio/samples` (tiros, recarga, explosão, passos). O `CREDITS.md` de lá declara CC0 para todas as gravações. O repositório não tem licença própria para os cortes.
- github.com/ABCDsolutions/OPERATION-BLACK-HORIZON, `d1fbd7b`, `shot_dmr.wav`. Origem e CC0 em `docs/ASSET_LICENSES.md`.
- github.com/kapishdima/soundcn, `7cbfbb3`, só a pasta `assets/kenney_impact-sounds`.

## Conferência de 30/12/2026

Todos os itens permitem uso comercial. Como cada um foi conferido:

- **Página de origem aberta, com a licença à vista:** The Free Firearm Sound Library, Fantozzi's Footsteps, Shotgun Reload Sound Effects (zer0_sol), Gun reload sounds (SpringySpringo), 25 CC0 bang (rubberduck), Footsteps (Leather, Cloth, Armor) (HaelDB: OGA-BY 3.0 ou CC0, usamos CC0), Impact Sounds (Kenney), AKM (LonesomeDucky), Service Pistol e Bolt Action Rifle (Poly Haven), pacote de armas de Rajil Jose Macatangay (archive.org), ambientCG e a licença do Microsoft Rocketbox.
- **Som comparado com a gravação original:** recarga, bomba e cartucho da escopeta, explosões, lançador e passos batem com os pacotes originais. Os 16 arquivos da Kenney são idênticos aos do pacote.
- **Modelo comparado com o original:** as sete peças da Quaternius têm as mesmas medidas ou a mesma contagem de triângulos do pacote, que traz o texto da CC0.
- **Só pela declaração de quem converteu ou cortou:** os tiros (pistola, SMG, rifle, escopeta e precisão), porque a biblioteca original não abriu no ambiente de trabalho; e as armas e os braços em primeira pessoa, convertidos pelo mini-cry. A licença da fonte está confirmada; a comparação arquivo por arquivo, não.

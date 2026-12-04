# Bonucci — Reglas y Contexto del Proyecto

## 1. Producto y dominio
- Marca: Bonucci (pizzas al molde caseras en Lago Rapel).
- Operación principal: viernes a domingo.
- Productos y precios base:
  - Promo: 2 Pizzas Variedades + Bebida 1.25 L ($13.000).
  - Pizzas al molde: Muzza ($5.000), Pepperoni ($6.000), Vegetariana ($6.000), Pollo Champiñón ($6.000), Napolitana ($6.000).
  - "Arma la tuya": $6.000 con base de salsa de tomate, mozzarella y hasta 3 ingredientes a elección.
  - Extras: Extra mozzarella (+$1.000), Ingrediente extra (+$500).
  - Salsas caseras: Ciboulette, Ají perejil, BBQ.
  - Encargos adicionales: repostería por encargo (tortas, queques y pan de pascua artesanal desde $5.000).
- Canal de cierre: generación automática de mensaje de WhatsApp al `+56 9 9869 5236` con el detalle de ítems, cantidad, salsas/notas, modalidad y total estimado.

## 2. Sistema visual (Opción A)
- Superficies claras y cálidas; evitar fondos negros pesados.
- Colores:
  - Fondo general: `#FAF7F2`
  - Superficie / tarjetas: `#FFFFFF`
  - Borde: `#E6DFD5`
  - Texto principal: `#1E1B18`
  - Texto secundario: `#5E574E`
  - Acento principal (CTA): `#C63B28` (hover `#A82E1E`, texto `#FFFFFF`)
  - Apoyo / etiquetas: `#2F6B3E`
- Tipografía: `Fraunces` para títulos principales y `DM Sans` para cuerpo, descripciones, precios y controles.

## 3. Stack y estilo de código
- HTML5 semántico, CSS3 con variables en `:root` y Vanilla JavaScript moderno.
- Priorizar código limpio, simple y fácil de leer, sin frameworks ni dependencias pesadas.
- Mantener la grilla centrada de `1200px` en escritorio y adaptación fluida a móvil (`390px` en adelante).

## 4. Flujo de interacción
- Navbar `sticky` con enlace a secciones y botón `Pedido (X)` actualizado en tiempo real.
- Hero directo con acciones `Ver Pizzas` y `Arma la tuya`.
- Al agregar productos: actualizar contador y total, mostrar barra inferior persistente cuando haya ítems y abrir el drawer lateral unificado con controles `- / +`, datos de entrega y envío a WhatsApp.
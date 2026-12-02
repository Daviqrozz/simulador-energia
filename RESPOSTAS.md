# Respostas

## 5. Erro de produção

### 1. O que eu percebi no log
Analisando `docs/incidente.log`, notei a seguinte sequência:

1. **2º POST (`14:03:58`):** percebi que a rota `POST /simulations` recebeu `"consumoKwh": "780"` (uma **string** no lugar de um número) e mesmo assim respondeu **201 Created** normalmente, porque não havia vírgula e o JavaScript converteu o valor por baixo dos panos.
2. **3º POST (`14:05:47`):** a mesma rota recebeu `"consumoKwh": "450"` e `"tarifa": "0,87"` (string com **vírgula** no padrão brasileiro) e retornou **500 Internal Server Error**:
   `Error: Valor monetário inválido: NaN` dentro de `formatarReais`.
3. **4º POST (`14:05:52`):** 5 segundos depois, provavelmente uma nova tentativa do cliente com o mesmo payload, o erro **500** se repetiu exatamente da mesma forma.

### 2. Causa raiz (na minha análise)
- **Falta de validação estrita na entrada da API:** `POST /simulations` não verificava se os campos numéricos eram realmente `number` válidos antes de calcular.
- **Coerção implícita do JavaScript:** quando veio `"780"`, o JS converteu a string para número silenciosamente nas contas aritméticas e mascarou o problema. Quando veio `"0,87"` (com vírgula), a conversão resultou em `NaN`.
- **Propagação do `NaN` e status HTTP errado:** o `NaN` atravessou o cálculo sem ser barrado e só lançou exceção na formatação da resposta (`formatarReais`), devolvendo `500` para um erro que era de entrada inválida do cliente (`400 Bad Request`).

### 3. Como a nossa versão evita esse problema
- **Validação estrita na API:** `POST /simulations` exige que `consumoKwh`, `tarifa` e `desconto` sejam `typeof === 'number'` e `Number.isFinite(...)`, além de respeitar os limites de negócio (`consumoKwh > 0`, `tarifa > 0`, `desconto` entre `5` e `30` e `tipoLigacao` válido). Entradas como `"450"` ou `"0,87"` são recusadas imediatamente com **400 Bad Request** e detalhes por campo.
- **Proteção na função de cálculo:** `calcularSimulacao` também valida seus argumentos antes de executar as contas.
- **Tratamento no frontend:** a tela aceita digitação no padrão brasileiro (com vírgula), mas converte e envia valores numéricos reais no JSON para a API.
- **Middleware global de erro:** garante que qualquer falha inesperada seja tratada sem derrubar o servidor.

### 4. Como garantimos isso
Os testes automatizados da API incluem um caso de regressão reproduzindo exatamente o payload do incidente (`{ consumoKwh: "450", tarifa: "0,87", tipoLigacao: "monofasico", desconto: 20 }`), garantindo que a resposta seja `400` e nunca `500`.

// Quem é o dono do estado guardado neste aparelho. Sem dono (modo convidado) o estado pode ser
// adotado por quem entrar; com dono diferente de quem entrou, ele é descartado — nunca é
// enviado para a conta de outra pessoa.
export const OWNER_KEY = 'gym_owner'
export const keepsLocalState = (owner, userId) => !owner || owner === userId

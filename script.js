
import { supabase } from './supabase.js';

const formLogin = document.getElementById('formLogin');
const mensagem = document.getElementById('mensagem');

const areaLogin = document.getElementById('areaLogin');
const areaAdmin = document.getElementById('areaAdmin');

const listaAgendamentos = document.getElementById('listaAgendamentos');
const mensagemAgendamentos = document.getElementById('mensagemAgendamentos');

const btnSair = document.getElementById('btnSair');
const filtroData = document.getElementById('filtroData');
const botoesFiltro = document.querySelectorAll('.filtro');

let agendamentosCache = [];
let filtroAtual = 'todos';

// DATA LOCAL

function obterDataLocal(data = new Date()) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}

// FORMATAR DATA PARA O BRASIL

function formatarData(data) {
    if (!data) return '';

    const partes = data.split('-');

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

// VERIFICAR ADMINISTRADOR

async function verificarAdministrador() {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return false;

    const { data, error } = await supabase.rpc('eh_administrador');

    if (error || data !== true) {
        await supabase.auth.signOut();
        return false;
    }

    return true;
}

// CARREGAR AGENDAMENTOS

async function carregarAgendamentos() {
    mensagemAgendamentos.textContent = 'Carregando agendamentos...';

    const { data, error } = await supabase
        .from('Agendamentos')
        .select('*')
        .order('data', { ascending: true });

    if (error) {
        console.error(error);
        mensagemAgendamentos.textContent = 'Erro ao carregar agendamentos.';
        return;
    }

    agendamentosCache = data || [];

    renderizarAgendamentos();
}

// APLICAR FILTROS

function obterAgendamentosFiltrados() {
    const hoje = obterDataLocal();

    const amanhaData = new Date();
    amanhaData.setDate(amanhaData.getDate() + 1);

    const amanha = obterDataLocal(amanhaData);

    if (filtroAtual === 'hoje') {
        return agendamentosCache.filter(item => item.data === hoje);
    }

    if (filtroAtual === 'amanha') {
        return agendamentosCache.filter(item => item.data === amanha);
    }

    if (filtroAtual === 'data') {
        const dataEscolhida = filtroData.value;

        return agendamentosCache.filter(
            item => item.data === dataEscolhida
        );
    }

    return agendamentosCache;
}

// MOSTRAR AGENDAMENTOS NA TABELA

function renderizarAgendamentos() {
    listaAgendamentos.innerHTML = '';

    const agendamentos = obterAgendamentosFiltrados();

    // Ordenar por data e horário

    agendamentos.sort((a, b) => {
        const comparacaoData = String(a.data || '').localeCompare(
            String(b.data || '')
        );

        if (comparacaoData !== 0) {
            return comparacaoData;
        }

        return String(a.horario || '').localeCompare(
            String(b.horario || '')
        );
    });

    if (agendamentos.length === 0) {
        mensagemAgendamentos.textContent =
            'Nenhum agendamento encontrado para este filtro.';

        return;
    }

    let dataAnterior = '';

    agendamentos.forEach(agendamento => {

        // SEPARAR POR DATA

        if (agendamento.data !== dataAnterior) {
            const linhaData = document.createElement('tr');
            linhaData.classList.add('linha-data');

            const celulaData = document.createElement('td');

            celulaData.colSpan = 6;
            celulaData.textContent =
                formatarData(agendamento.data);

            linhaData.appendChild(celulaData);
            listaAgendamentos.appendChild(linhaData);

            dataAnterior = agendamento.data;
        }

        const linha = document.createElement('tr');

        const campos = [
            agendamento.nome,
            agendamento.telefone,
            agendamento.servico,
            formatarData(agendamento.data),
            agendamento.horario
        ];

        campos.forEach(valor => {
            const celula = document.createElement('td');

            celula.textContent = valor ?? '';

            linha.appendChild(celula);
        });

        // BOTÃO CANCELAR

        const celulaAcao = document.createElement('td');

        const botaoCancelar = document.createElement('button');

        botaoCancelar.textContent = 'Cancelar';
        botaoCancelar.classList.add('botao-cancelar');

        botaoCancelar.addEventListener('click', async () => {

            const confirmar = confirm(
                'Deseja realmente cancelar este agendamento?'
            );

            if (!confirmar) return;

            botaoCancelar.disabled = true;
            botaoCancelar.textContent = 'Cancelando...';

            const { error } = await supabase
                .from('Agendamentos')
                .delete()
                .eq('id', agendamento.id);

            if (error) {
                console.error(error);

                alert('Erro ao cancelar agendamento.');

                botaoCancelar.disabled = false;
                botaoCancelar.textContent = 'Cancelar';

                return;
            }

            alert('Agendamento cancelado com sucesso!');

            await carregarAgendamentos();
        });

        celulaAcao.appendChild(botaoCancelar);
        linha.appendChild(celulaAcao);

        listaAgendamentos.appendChild(linha);
    });

    mensagemAgendamentos.textContent =
        agendamentos.length + ' agendamento(s) encontrado(s).';
}

// CLIQUE NOS FILTROS

botoesFiltro.forEach(botao => {

    botao.addEventListener('click', () => {

        filtroAtual = botao.dataset.filtro;

        filtroData.value = '';

        botoesFiltro.forEach(item => {
            item.classList.remove('ativo');
        });

        botao.classList.add('ativo');

        renderizarAgendamentos();
    });

});

// ESCOLHER DATA ESPECÍFICA

filtroData.addEventListener('change', () => {

    if (filtroData.value) {
        filtroAtual = 'data';

        botoesFiltro.forEach(botao => {
            botao.classList.remove('ativo');
        });

    } else {
        filtroAtual = 'todos';

        botoesFiltro.forEach(botao => {
            botao.classList.toggle(
                'ativo',
                botao.dataset.filtro === 'todos'
            );
        });
    }

    renderizarAgendamentos();

});

// LOGIN

formLogin.addEventListener('submit', async (event) => {

    event.preventDefault();

    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;

    mensagem.textContent = 'Verificando acesso...';

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password: senha
    });

    if (error) {
        mensagem.textContent = 'E-mail ou senha incorretos.';
        console.error(error);
        return;
    }

    const autorizado = await verificarAdministrador();

    if (!autorizado) {
        mensagem.textContent =
            'Você não tem permissão de administrador.';

        return;
    }

    areaLogin.style.display = 'none';
    areaAdmin.style.display = 'block';

    await carregarAgendamentos();

});

// SAIR

btnSair.addEventListener('click', async () => {

    await supabase.auth.signOut();

    areaAdmin.style.display = 'none';
    areaLogin.style.display = 'block';

    mensagem.textContent = 'Você saiu da sua conta.';

});

// INICIAR PAINEL

async function iniciarPainel() {

    const autorizado = await verificarAdministrador();

    if (autorizado) {

        areaLogin.style.display = 'none';
        areaAdmin.style.display = 'block';

        await carregarAgendamentos();

    }

}

iniciarPainel();

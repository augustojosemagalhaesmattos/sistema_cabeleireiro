import { supabase } from './supabase.js';

const formLogin = document.getElementById('formLogin');
const mensagem = document.getElementById('mensagem');

const areaLogin = document.getElementById('areaLogin');
const areaAdmin = document.getElementById('areaAdmin');

const listaAgendamentos = document.getElementById('listaAgendamentos');
const mensagemAgendamentos = document.getElementById('mensagemAgendamentos');
const btnSair = document.getElementById('btnSair');

const filtroData = document.getElementById('filtroData');
const btnHoje = document.getElementById('btnHoje');
const btnTodos = document.getElementById('btnTodos');

let todosAgendamentos = [];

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

    listaAgendamentos.innerHTML = '';
    todosAgendamentos = data;

   
data.forEach(agendamento => {
    const linha = document.createElement('tr');

    const campos = [
        agendamento.nome,
        agendamento.telefone,
        agendamento.servico,
        agendamento.data,
        agendamento.horario
    ];

    campos.forEach(valor => {
        const celula = document.createElement('td');
        celula.textContent = valor ?? '';
        linha.appendChild(celula);
    });

    // Criar botão de cancelar
    const celulaAcao = document.createElement('td');

    const botaoCancelar = document.createElement('button');

    botaoCancelar.textContent = 'Cancelar';
    botaoCancelar.style.background = '#8b0000';
    botaoCancelar.style.color = 'white';
    botaoCancelar.style.padding = '8px 12px';
    botaoCancelar.style.border = 'none';
    botaoCancelar.style.borderRadius = '5px';

    botaoCancelar.addEventListener('click', async () => {
        const confirmar = confirm(
            'Deseja realmente cancelar este agendamento?'
        );

        if (!confirmar) return;

        const { error } = await supabase
            .from('Agendamentos')
            .delete()
            .eq('id', agendamento.id);

        if (error) {
            console.error(error);
            alert('Erro ao cancelar agendamento.');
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
        data.length + ' agendamento(s) encontrado(s).';
}

function exibirAgendamentos(agendamentos) {

    listaAgendamentos.innerHTML = '';
    agendamentos.sort((a, b) =>
    a.horario.localeCompare(b.horario)
);

    agendamentos.forEach(agendamento => {

        const linha = document.createElement('tr');

        const campos = [
            agendamento.nome,
            agendamento.telefone,
            agendamento.servico,
            agendamento.data,
            agendamento.horario
        ];

        campos.forEach(valor => {
            const celula = document.createElement('td');
            celula.textContent = valor ?? '';
            linha.appendChild(celula);
        });

        const celulaAcao = document.createElement('td');

        const botaoCancelar = document.createElement('button');

        botaoCancelar.textContent = 'Cancelar';
        botaoCancelar.style.background = '#8b0000';
        botaoCancelar.style.color = 'white';
        botaoCancelar.style.padding = '8px 12px';
        botaoCancelar.style.border = 'none';
        botaoCancelar.style.borderRadius = '5px';

        botaoCancelar.addEventListener('click', async () => {

            const confirmar = confirm(
                'Deseja realmente cancelar este agendamento?'
            );

            if (!confirmar) return;

            const { error } = await supabase
                .from('Agendamentos')
                .delete()
                .eq('id', agendamento.id);

            if (error) {
                console.error(error);
                alert('Erro ao cancelar agendamento.');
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
        mensagem.textContent = 'Você não tem permissão de administrador.';
        return;
    }

    areaLogin.style.display = 'none';
    areaAdmin.style.display = 'block';

    await carregarAgendamentos();
});

btnSair.addEventListener('click', async () => {
    await supabase.auth.signOut();

    areaAdmin.style.display = 'none';
    areaLogin.style.display = 'block';
    mensagem.textContent = 'Você saiu da sua conta.';
});

async function iniciarPainel() {
    const autorizado = await verificarAdministrador();

    if (autorizado) {
        areaLogin.style.display = 'none';
        areaAdmin.style.display = 'block';
        await carregarAgendamentos();
    }
}

iniciarPainel();

// Filtrar pela data selecionada
filtroData.addEventListener('change', () => {

    const dataSelecionada = filtroData.value;

    if (!dataSelecionada) {
        exibirAgendamentos(todosAgendamentos);
        return;
    }

    const filtrados = todosAgendamentos.filter(agendamento =>
        agendamento.data === dataSelecionada
    );

    exibirAgendamentos(filtrados);
});


// Mostrar somente os agendamentos de hoje
btnHoje.addEventListener('click', () => {

    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');

    const dataHoje = `${ano}-${mes}-${dia}`;

    filtroData.value = dataHoje;

    const filtrados = todosAgendamentos.filter(agendamento =>
        agendamento.data === dataHoje
    );

    exibirAgendamentos(filtrados);
});


// Mostrar todos os agendamentos
btnTodos.addEventListener('click', () => {

    filtroData.value = '';

    exibirAgendamentos(todosAgendamentos);
});

import { supabase } from './supabase.js';

const dataInput = document.getElementById("data");
const horariosDiv = document.getElementById("horarios");
const horarioSelecionado = document.getElementById("horarioSelecionado");
const formulario = document.getElementById("formAgendamento");
const mensagem = document.getElementById("mensagem");

const horariosDisponiveis = [
    "09:00", "10:00", "11:00",
    "12:00", "13:00", "14:00",
    "15:00", "16:00", "17:00"
];

// Horários reservados nesta sessão
let agendamentos = [];

const hoje = new Date();
dataInput.min = [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, "0"),
    String(hoje.getDate()).padStart(2, "0")
].join("-");

dataInput.addEventListener("change", mostrarHorarios);

async function mostrarHorarios() {
    const dataEscolhida = dataInput.value;

    horariosDiv.innerHTML = "";
    horarioSelecionado.value = "";

    if (!dataEscolhida) {
        horariosDiv.innerHTML = "<p>Selecione uma data.</p>";
        return;
    }

    const diaSemana = new Date(
        dataEscolhida + "T12:00:00"
    ).getDay();

    if (diaSemana === 0) {
        horariosDiv.innerHTML =
            "<p>Não temos atendimento aos domingos.</p>";
        return;
    }

    const { data: reservas, error } = await supabase.rpc(
        "horarios_ocupados",
        { p_data: dataEscolhida }
    );

    if (error) {
        console.error(error);
        horariosDiv.innerHTML =
            "<p>Erro ao carregar horários.</p>";
        return;
    }

    horariosDisponiveis.forEach(horario => {
        const ocupado = reservas.some(a =>
            a.horario.startsWith(horario)
        );

        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "horario";
        botao.textContent = ocupado ? "Ocupado" : horario;
        botao.disabled = ocupado;

        botao.addEventListener("click", () => {
            document.querySelectorAll(".horario").forEach(b => {
                b.classList.remove("selecionado");
            });

            botao.classList.add("selecionado");
            horarioSelecionado.value = horario;
        });

        horariosDiv.appendChild(botao);
    });
}

// Enviar agendamento para o Supabase
formulario.addEventListener("submit", async function(event) {
    event.preventDefault();

    const novoAgendamento = {
        servico: document.getElementById("servico").value,
        data: dataInput.value,
        horario: horarioSelecionado.value,
        nome: document.getElementById("nome").value.trim(),
        telefone: document.getElementById("telefone").value.trim()
    };

    if (!novoAgendamento.horario) {
        mensagem.textContent = "Escolha um horário disponível.";
        mensagem.style.color = "red";
        return;
    }

    mensagem.textContent = "Salvando agendamento...";
    
    const { error } = await supabase
        .from("Agendamentos")
        .insert([novoAgendamento]);

    if (error) {
        console.error("Erro ao salvar:", error);

        if (error.code === "23505") {
            mensagem.textContent =
                "Esse horário já foi reservado. Escolha outro.";
        } else {
            mensagem.textContent =
                "Não foi possível realizar o agendamento.";
        }

        mensagem.style.color = "red";
        return;
    }

    await mostrarHorarios();

    mensagem.textContent =
        `Agendamento confirmado para ${novoAgendamento.data} às ${novoAgendamento.horario}!`;

    // Abrir WhatsApp do cabeleireiro
    const telefoneCabeleireiro = "5532988859917";

    const textoWhatsApp = `
Novo agendamento!

Cliente: ${novoAgendamento.nome}
Telefone: ${novoAgendamento.telefone}
Serviço: ${novoAgendamento.servico}
Data: ${novoAgendamento.data}
Horário: ${novoAgendamento.horario}
    `;

    const mensagemWhatsApp = encodeURIComponent(textoWhatsApp);

    const linkWhatsApp = `https://wa.me/${telefoneCabeleireiro}?text=${mensagemWhatsApp}`;

    window.open(linkWhatsApp, "_blank");


    mensagem.style.color = "green";

    formulario.reset();
    horarioSelecionado.value = "";
    horariosDiv.innerHTML =
        "<p>Selecione uma data para ver os horários.</p>";
});

console.log("Sistema conectado ao Supabase!");
// Atualização automática dos horários
supabase
    .channel('atualizacao-agendamentos')
    .on(
        'postgres_changes',
        {
            event: '*',
            schema: 'public',
            table: 'Agendamentos'
        },
        () => {
            console.log("Agendamentos atualizados!");

            if (dataInput.value) {
                mostrarHorarios();
            }
        }
    )
    .subscribe();

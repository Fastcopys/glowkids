"use client";

import { useState } from "react";

const ageRanges = [
  ["menor-1", "Menos de 1 año"],
  ["1-2", "1 a 2 años"],
  ["2-3", "2 a 3 años"],
  ["3-4", "3 a 4 años"],
  ["4-5", "4 a 5 años"],
  ["5-6", "5 a 6 años"],
  ["mayor-6", "Más de 6 años"],
] as const;

const questions = [
  ["comunicacion", "¿Tu hijo utiliza gestos, palabras o señales para pedir lo que necesita?"],
  ["comprension", "¿Comprende instrucciones simples dentro de actividades cotidianas?"],
  ["expresion", "¿Expresa ideas o necesidades con palabras, frases o otros medios de comunicación?"],
  ["interaccion", "¿Participa en intercambios sencillos con otras personas?"],
];

export function DevelopmentGuide() {
  const [ageRange, setAgeRange] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [completed, setCompleted] = useState(false);

  const answerQuestion = (id: string, answer: string) => {
    setAnswers((current) => ({ ...current, [id]: answer }));
  };

  return (
    <section className="development-guide">
      <div className="guide-step">
        <span>1</span>
        <div>
          <h2>Selecciona la edad</h2>
          <div className="guide-options">
            {ageRanges.map(([value, label]) => (
              <button className={ageRange === value ? "selected" : ""} type="button" key={value} onClick={() => { setAgeRange(value); setCompleted(false); }}>{label}</button>
            ))}
          </div>
        </div>
      </div>
      {ageRange && (
        <div className="guide-step">
          <span>2</span>
          <div>
            <h2>Observa situaciones cotidianas</h2>
            <p>Responde según lo que ocurre con mayor frecuencia. No hay respuestas correctas o incorrectas.</p>
            {questions.map(([id, question]) => (
              <fieldset className="guide-question" key={id}>
                <legend>{question}</legend>
                <div>
                  {["Sí", "No", "En proceso", "No estoy seguro"].map((answer) => (
                    <label key={answer}><input type="radio" name={id} checked={answers[id] === answer} onChange={() => answerQuestion(id, answer)} />{answer}</label>
                  ))}
                </div>
              </fieldset>
            ))}
            <button className="button" type="button" disabled={Object.keys(answers).length !== questions.length} onClick={() => setCompleted(true)}>Ver orientación</button>
          </div>
        </div>
      )}
      {completed && (
        <div className="guide-result" role="status">
          <h2>Orientación general</h2>
          <p>Observa cómo se desarrollan estas habilidades en situaciones naturales y comparte tus inquietudes con un profesional. Esta herramienta educativa no realiza diagnósticos ni calcula riesgos clínicos.</p>
          <a className="button" href="/citas">Solicitar orientación profesional</a>
        </div>
      )}
    </section>
  );
}

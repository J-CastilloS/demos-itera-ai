let userId = localStorage.getItem('userId') || Math.random().toString(36).substr(2, 9);
localStorage.setItem('userId', userId);

// API Helper - usa la URL de Lambda si está configurada, sino usa rutas relativas
const API_BASE = typeof API_CONFIG !== 'undefined' ? API_CONFIG.baseURL : '';

function apiUrl(path) {
    return `${API_BASE}${path}`;
}

// Helper para acceso seguro a elementos DOM
const DOMHelper = {
    safeGetElement(id) {
        const el = document.getElementById(id);
        if (!el) console.warn(`Element ${id} not found`);
        return el;
    },
    
    safeSetProperty(id, property, value) {
        const el = this.safeGetElement(id);
        if (el) el[property] = value;
    },
    
    safeSetStyle(id, property, value) {
        const el = this.safeGetElement(id);
        if (el && el.style) el.style[property] = value;
    }
};

const chatContainer = DOMHelper.safeGetElement('chatContainer');
const messageInput = DOMHelper.safeGetElement('messageInput');
const sendBtn = null; // No existe en el HTML actual, se maneja con Enter
const loadingOverlay = DOMHelper.safeGetElement('loadingOverlay');
const quickActions = DOMHelper.safeGetElement('quickActions');

let currentRole = null;

// Deshabilitar input por defecto
if (messageInput) {
    messageInput.disabled = true;
    messageInput.placeholder = 'Usa los botones para interactuar...';
}

// Event listener para enviar mensaje
if (messageInput) {
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !messageInput.disabled) {
            e.preventDefault();
            sendUserMessage();
        }
    });
}

// Enviar mensaje del usuario
function sendUserMessage() {
    if (!messageInput) return;
    
    const message = messageInput.value.trim();
    if (!message) return;
    
    messageInput.value = '';
    addMessage(message, 'user');
    
    // Respuesta simple del bot
    setTimeout(() => {
        addMessage('✅ Respuesta registrada. Continua con los botones cuando estes listo.', 'bot');
    }, 500);
}

// Enviar mensaje rápido (seleccionar rol)
function sendQuickMessage(message) {
    // Extraer el rol del mensaje
    if (message.includes('Data Engineer')) currentRole = 'Data Engineer';
    else if (message.includes('Full Stack')) currentRole = 'Full Stack Developer';
    else if (message.includes('Cloud Architect')) currentRole = 'Cloud Architect';
    else if (message.includes('DevOps')) currentRole = 'DevOps Engineer';
    
    // Ocultar quick actions
    if (quickActions) {
        quickActions.style.display = 'none';
    }
    
    // Agregar mensaje del usuario
    addMessage(message, 'user');
    
    // Mostrar indicador de escritura
    showTypingIndicator();
    
    // Simular respuesta
    setTimeout(() => {
        removeTypingIndicator();
        addMessage(`✅ Trayectoria generada para ${currentRole}. Usa los botones para explorar.`, 'bot');
        
        // Mostrar botones de acción
        addActionButtons(currentRole);
    }, 1000);
}

// Mostrar input para rol personalizado
function showCustomRoleInput() {
    if (quickActions) {
        quickActions.style.display = 'none';
    }
    
    addMessage('¿Qué rol te gustaría explorar?', 'bot');
    
    // Crear input personalizado
    const inputContainer = document.createElement('div');
    inputContainer.className = 'custom-role-input';
    inputContainer.style.cssText = 'display: flex; gap: 8px; margin: 16px 0; padding: 0 16px;';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Ej: Machine Learning Engineer, Product Manager...';
    input.style.cssText = 'flex: 1; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 14px;';
    input.id = 'customRoleInput';
    
    const submitBtn = document.createElement('button');
    submitBtn.className = 'quick-btn';
    submitBtn.textContent = '✓';
    submitBtn.style.cssText = 'margin: 0; min-width: 50px;';
    submitBtn.onclick = submitCustomRole;
    
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            submitCustomRole();
        }
    });
    
    inputContainer.appendChild(input);
    inputContainer.appendChild(submitBtn);
    chatContainer.appendChild(inputContainer);
    chatContainer.scrollTop = chatContainer.scrollHeight;
    
    input.focus();
}

// Enviar rol personalizado
async function submitCustomRole() {
    const input = document.getElementById('customRoleInput');
    if (!input) return;
    
    const customRole = input.value.trim();
    
    if (!customRole) {
        alert('Por favor escribe un rol válido.');
        return;
    }
    
    // Validar longitud mínima
    if (customRole.length < 3) {
        alert('El rol debe tener al menos 3 caracteres.');
        return;
    }
    
    // Remover el input
    const container = input.closest('.custom-role-input');
    if (container) container.remove();
    
    // Agregar mensaje del usuario
    addMessage(`Quiero capacitarme como ${customRole}`, 'user');
    showTypingIndicator();
    
    try {
        // Validar que sea un rol técnico válido
        const response = await fetch(apiUrl('/api/validate-role'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: customRole })
        });
        
        const data = await response.json();
        
        removeTypingIndicator();
        
        if (data.valid) {
            currentRole = data.normalizedRole || customRole;
            addMessage(`✅ Trayectoria generada para ${currentRole}. Usa los botones para explorar.`, 'bot');
            addActionButtons(currentRole);
        } else {
            addMessage(`❌ "${customRole}" no parece ser un rol técnico válido. Por favor intenta con otro rol (ej: Machine Learning Engineer, QA Engineer, etc.)`, 'bot');
            
            // Mostrar botones de nuevo
            setTimeout(() => {
                if (quickActions) quickActions.style.display = 'grid';
            }, 1000);
        }
    } catch (error) {
        removeTypingIndicator();
        addMessage('Error al validar el rol. Por favor intenta de nuevo.', 'bot');
        setTimeout(() => {
            if (quickActions) quickActions.style.display = 'grid';
        }, 1000);
    }
}

// Agregar mensaje al chat
function addMessage(text, type) {
    if (!chatContainer) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;

    messageDiv.appendChild(contentDiv);
    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Agregar mensaje con HTML (mejorado para proyectos y test)
function addMessageHTML(html, type) {
    if (!chatContainer) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    // Detectar si es un proyecto, test o CV para aplicar formato especial
    if (html.includes('PROYECTOS PRACTICOS')) {
        contentDiv.innerHTML = formatProjects(html);
    } else if (html.includes('TEST DE COMPETENCIAS')) {
        contentDiv.innerHTML = formatTest(html);
    } else {
        contentDiv.innerHTML = formatMarkdown(html);
    }

    messageDiv.appendChild(contentDiv);
    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Formatear proyectos con estilo atractivo
function formatProjects(text) {
    let formatted = '';
    const lines = text.split('\n');
    let inProject = false;
    let inObjectives = false;
    let stackLine = '';
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.includes('PROYECTOS PRACTICOS')) {
            formatted += '<div class="section-title">🚀 ' + line + '</div>';
        } else if (line.match(/^PROYECTO \d+:/)) {
            if (inProject) {
                if (inObjectives) formatted += '</ul></div>';
                formatted += '</div>'; // Cerrar proyecto anterior
            }
            formatted += '<div class="project-card">';
            formatted += '<div class="project-header">';
            formatted += '<span class="project-number">' + line.split(':')[0] + '</span>';
            formatted += '<h3>' + line.split(':')[1].trim() + '</h3>';
            formatted += '</div>';
            inProject = true;
            inObjectives = false;
        } else if (line.startsWith('Descripcion:')) {
            formatted += '<div class="project-description">' + line.replace('Descripcion:', '').trim() + '</div>';
        } else if (line === 'Objetivos:') {
            formatted += '<div class="project-section"><strong>🎯 Objetivos:</strong><ul>';
            inObjectives = true;
        } else if (line.startsWith('•') && inObjectives) {
            formatted += '<li>' + line.substring(1).trim() + '</li>';
        } else if (line === 'Stack Tecnologico:' || line.startsWith('Stack Tecnologico:')) {
            if (inObjectives) {
                formatted += '</ul></div>';
                inObjectives = false;
            }
            // Buscar la siguiente linea con contenido
            let stackContent = line.includes(':') ? line.split(':')[1].trim() : '';
            if (!stackContent && i + 1 < lines.length) {
                stackContent = lines[i + 1].trim();
            }
            formatted += '<div class="project-section"><strong>🛠️ Stack Tecnológico:</strong><br>' + stackContent + '</div>';
        } else if (line.startsWith('Tiempo Estimado:')) {
            if (inObjectives) {
                formatted += '</ul></div>';
                inObjectives = false;
            }
            formatted += '<div class="project-meta">';
            formatted += '<span class="meta-item">⏱️ ' + line.replace('Tiempo Estimado:', '').trim() + '</span>';
        } else if (line.startsWith('Nivel:')) {
            const nivel = line.replace('Nivel:', '').trim();
            formatted += '<span class="meta-item level-' + nivel + '">📊 Nivel: ' + nivel + '</span>';
            formatted += '</div>';
        } else if (line === '---') {
            if (inObjectives) {
                formatted += '</ul></div>';
                inObjectives = false;
            }
            if (inProject) {
                formatted += '</div>'; // Cerrar proyecto
                inProject = false;
            }
        }
    }
    
    if (inObjectives) formatted += '</ul></div>';
    if (inProject) formatted += '</div>'; // Cerrar último proyecto
    
    return formatted;
}

// Formatear test con estilo atractivo e interactivo
function formatTest(text) {
    let formatted = '';
    const lines = text.split('\n');
    let inQuestion = false;
    let inScenario = false;
    let questionNum = 0;
    let currentSection = false;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.includes('TEST DE COMPETENCIAS')) {
            formatted += '<div class="section-title">📝 ' + line + '</div>';
        } else if (line.match(/^PARTE 1:/)) {
            // Cerrar elementos previos
            if (inQuestion) { formatted += '</div>'; inQuestion = false; }
            if (currentSection) { formatted += '</div>'; }
            
            formatted += '<div class="test-section">';
            formatted += '<div class="test-part">PARTE 1</div>';
            formatted += '<h3>Preguntas Tecnicas</h3>';
            formatted += '<form id="testForm">';
            currentSection = true;
        } else if (line.match(/^\d+\./)) {
            if (inQuestion) formatted += '</div>';
            questionNum++;
            formatted += '<div class="test-question">';
            formatted += '<span class="question-number">' + questionNum + '</span>';
            formatted += '<p>' + line.substring(line.indexOf('.') + 1).trim() + '</p>';
            inQuestion = true;
        } else if (line.match(/^[a-d]\)/)) {
            const optionLetter = line[0];
            const optionText = line.substring(2).trim();
            formatted += '<label class="test-option">';
            formatted += '<input type="radio" name="q' + questionNum + '" value="' + optionLetter + '" required>';
            formatted += '<span>' + optionLetter + ')</span> ' + optionText;
            formatted += '</label>';
        } else if (line.startsWith('RESPUESTA_CORRECTA:')) {
            // Ignorar, solo para el backend
            continue;
        } else if (line.match(/^PARTE 2:/)) {
            if (inQuestion) { formatted += '</div>'; inQuestion = false; }
            if (currentSection) { 
                formatted += '</form>';
                formatted += '<button class="verify-btn" onclick="verifyAnswers()">✓ Verificar Respuestas</button>';
                formatted += '<div id="testResults"></div>';
                formatted += '</div>'; 
                currentSection = false; 
            }
            
            formatted += '<div class="test-section" id="part2Section" style="display:none;">';
            formatted += '<div class="test-part">PARTE 2</div>';
            formatted += '<h3>Escenario Practico</h3>';
            inScenario = true;
        } else if (line.length > 0 && inScenario && !line.match(/^PARTE/)) {
            // Mejorar formato de Parte 2 - detectar listas numeradas y bullets
            if (line.match(/^\d+\./)) {
                // Lista numerada
                formatted += '<p class="scenario-text" style="margin-left: 20px; text-indent: -20px;">' + line + '</p>';
            } else if (line.match(/^[•\-]/)) {
                // Lista con bullets
                formatted += '<p class="scenario-text" style="margin-left: 20px; text-indent: -20px;">' + line + '</p>';
            } else {
                // Párrafo normal
                formatted += '<p class="scenario-text">' + line + '</p>';
            }
        }
    }
    
    // Cerrar elementos abiertos
    if (inQuestion) formatted += '</div>';
    if (inScenario) {
        formatted += '<textarea id="scenarioAnswer" class="scenario-input" placeholder="Escribe tu respuesta aqui..." rows="8"></textarea>';
        formatted += '<button class="verify-btn" onclick="submitScenario()">📤 Enviar Respuesta</button>';
        formatted += '<div id="scenarioFeedback"></div>';
        formatted += '</div>';
    }
    
    return formatted;
}

// Mostrar indicador de escritura
function showTypingIndicator() {
    if (!chatContainer) return;
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message message-bot';
    typingDiv.id = 'typingIndicator';

    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;

    typingDiv.appendChild(indicator);
    chatContainer.appendChild(typingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Remover indicador de escritura
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Formatear markdown básico
function formatMarkdown(text) {
    text = text.replace(/\n/g, '<br>');
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return text;
}

// Agregar botones de acción
function addActionButtons(role, excludeButtons = []) {
    if (!chatContainer) return;
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'action-buttons';
    buttonContainer.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0;';
    
    const allButtons = [
        { id: 'projects', icon: '🚀', text: 'Ver Proyectos', action: () => showProjects(role, buttonContainer) },
        { id: 'test', icon: '📝', text: 'Test de Competencias', action: () => showCompetencyTest(role, buttonContainer) },
        { id: 'cv', icon: '📄', text: 'Alinear mi CV', action: () => showCVAlignment(role, buttonContainer) },
        { id: 'download', icon: '📥', text: 'Descargar PDF', action: () => downloadTrainingPDF(role, buttonContainer) }
    ];
    
    const buttons = allButtons.filter(btn => !excludeButtons.includes(btn.id));
    
    buttons.forEach(btn => {
        const button = document.createElement('button');
        button.className = 'quick-btn';
        button.style.cssText = 'margin: 0; flex: 1; min-width: 140px;';
        button.innerHTML = `<span class="quick-icon">${btn.icon}</span><span>${btn.text}</span>`;
        button.onclick = btn.action;
        buttonContainer.appendChild(button);
    });
    
    chatContainer.appendChild(buttonContainer);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Mostrar proyectos
async function showProjects(role, buttonContainer) {
    buttonContainer.remove();
    addMessage('Quiero ver proyectos prácticos', 'user');
    showTypingIndicator();
    
    // Deshabilitar input siempre
    disableInput();
    
    try {
        const response = await fetch(apiUrl('/api/projects'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, userId })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        addMessageHTML(data.projects, 'bot');
        
        // Mostrar botones restantes
        addActionButtons(role, ['projects']);
    } catch (error) {
        removeTypingIndicator();
        addMessage('Error al cargar proyectos.', 'bot');
    }
}

// Mostrar test de competencias
async function showCompetencyTest(role, buttonContainer) {
    buttonContainer.remove();
    addMessage('Quiero hacer el test de competencias', 'user');
    showTypingIndicator();
    
    // Guardar rol actual para las funciones de verificación
    window.currentTestRole = role;
    
    try {
        const response = await fetch(apiUrl('/api/competency-test'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, userId })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        addMessageHTML(data.test, 'bot');
        
        // Mostrar botones restantes
        addActionButtons(role, ['test']);
    } catch (error) {
        removeTypingIndicator();
        addMessage('Error al cargar el test.', 'bot');
    }
}

// Verificar respuestas del test
async function verifyAnswers() {
    const form = document.getElementById('testForm');
    if (!form) return;
    
    // Validar que todas las preguntas estén respondidas
    const formData = new FormData(form);
    const answers = {};
    let allAnswered = true;
    
    for (let i = 1; i <= 5; i++) {
        const answer = formData.get('q' + i);
        if (!answer) {
            allAnswered = false;
            break;
        }
        answers['q' + i] = answer;
    }
    
    if (!allAnswered) {
        alert('Por favor responde todas las preguntas antes de verificar.');
        return;
    }
    
    // Deshabilitar botón mientras se verifica
    const verifyBtn = document.querySelector('.verify-btn');
    if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.textContent = 'Verificando...';
    }
    
    try {
        const response = await fetch(apiUrl('/api/verify-answers'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answers, role: window.currentTestRole })
        });
        
        const data = await response.json();
        
        // Guardar resultados para mostrar al final
        window.testPart1Results = data;
        
        // Mostrar solo resultados sin nivel
        const resultsDiv = document.getElementById('testResults');
        resultsDiv.innerHTML = `
            <div class="test-results">
                <h4>📊 Resultados Parte 1</h4>
                <div class="result-score">
                    <span class="score-number">${data.correct}/${data.total}</span>
                    <span class="score-percentage">${data.percentage}%</span>
                </div>
                <p class="result-message">
                    ${data.percentage >= 80 ? '¡Excelente! Dominas los conceptos fundamentales.' : 
                      data.percentage >= 60 ? 'Buen trabajo. Continua con la Parte 2.' : 
                      'Continua con la Parte 2 para completar la evaluacion.'}
                </p>
            </div>
        `;
        
        // Marcar respuestas correctas e incorrectas
        Object.keys(data.results).forEach(key => {
            const questionInputs = document.querySelectorAll(`input[name="${key}"]`);
            questionInputs.forEach(input => {
                const label = input.closest('.test-option');
                if (input.checked) {
                    if (data.results[key] === 'correct') {
                        label.classList.add('correct-answer');
                    } else {
                        label.classList.add('incorrect-answer');
                    }
                }
            });
        });
        
        // Deshabilitar todas las opciones
        const allInputs = form.querySelectorAll('input[type="radio"]');
        allInputs.forEach(input => input.disabled = true);
        
        // Ocultar botón de verificar
        if (verifyBtn) verifyBtn.style.display = 'none';
        
        // Mostrar Parte 2
        setTimeout(() => {
            const part2 = document.getElementById('part2Section');
            if (part2) {
                part2.style.display = 'block';
                part2.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 1000);
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al verificar respuestas. Intenta de nuevo.');
        if (verifyBtn) {
            verifyBtn.disabled = false;
            verifyBtn.textContent = '✓ Verificar Respuestas';
        }
    }
}

// Enviar respuesta del escenario
async function submitScenario() {
    const textarea = document.getElementById('scenarioAnswer');
    if (!textarea) return;
    
    const answer = textarea.value.trim();
    
    // Validación mejorada
    if (!answer) {
        alert('Por favor escribe tu respuesta antes de enviar.');
        return;
    }
    
    // Aumentar longitud mínima a 100 caracteres
    if (answer.length < 100) {
        alert('Tu respuesta es muy corta. Por favor proporciona una respuesta más detallada (mínimo 100 caracteres).');
        return;
    }
    
    // Validar palabras únicas (detectar respuestas repetitivas)
    const words = answer.toLowerCase().match(/\b\w+\b/g) || [];
    const uniqueWords = new Set(words);
    if (uniqueWords.size < 15) {
        alert('Tu respuesta parece incompleta. Por favor proporciona más detalles técnicos y variedad en tu explicación.');
        return;
    }
    
    // Validar que no sea solo caracteres aleatorios
    const meaningfulWords = words.filter(w => w.length > 3);
    if (meaningfulWords.length < 10) {
        alert('Tu respuesta debe contener términos técnicos relevantes y explicaciones detalladas.');
        return;
    }
    
    // Validar que tenga al menos algunas palabras largas (términos técnicos)
    const technicalWords = words.filter(w => w.length > 6);
    if (technicalWords.length < 3) {
        alert('Tu respuesta debe incluir conceptos técnicos específicos relacionados con el rol.');
        return;
    }
    
    // Obtener el texto del escenario (la pregunta)
    const part2Section = document.getElementById('part2Section');
    let scenario = '';
    if (part2Section) {
        const scenarioTexts = part2Section.querySelectorAll('.scenario-text');
        scenario = Array.from(scenarioTexts).map(el => el.textContent).join(' ');
    }
    
    // Deshabilitar textarea y botón
    const submitBtn = document.querySelector('#part2Section .verify-btn');
    textarea.disabled = true;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Evaluando...';
    }
    
    try {
        const response = await fetch(apiUrl('/api/evaluate-scenario'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answer, role: window.currentTestRole, scenario })
        });
        
        const data = await response.json();
        
        // Calcular nivel final combinando Parte 1 y Parte 2
        const part1Score = window.testPart1Results ? window.testPart1Results.percentage : 0;
        const part2Score = data.score || 0;
        const finalScore = (part1Score * 0.5) + (part2Score * 5); // Parte 1: 50%, Parte 2: 50%
        
        let finalLevel = 'Junior';
        if (finalScore >= 75) finalLevel = 'Senior';
        else if (finalScore >= 55) finalLevel = 'Mid';
        
        // Mostrar feedback con nivel final
        const feedbackDiv = document.getElementById('scenarioFeedback');
        
        // Procesar evaluación para formato mejorado
        const lines = data.evaluation.split('\n');
        let puntuacion = '';
        let aspectosPositivos = [];
        let areasMejora = [];
        let currentSection = '';
        
        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('PUNTUACION:')) {
                puntuacion = trimmed;
            } else if (trimmed.startsWith('ASPECTOS POSITIVOS:')) {
                currentSection = 'positivos';
            } else if (trimmed.startsWith('AREAS DE MEJORA:')) {
                currentSection = 'mejora';
            } else if (trimmed.startsWith('-') || trimmed.startsWith('•')) {
                // Eliminar tanto guiones como bullets del inicio
                let content = trimmed;
                if (content.startsWith('-')) content = content.substring(1).trim();
                if (content.startsWith('•')) content = content.substring(1).trim();
                
                if (content && content.toLowerCase() !== 'ninguno') {
                    if (currentSection === 'positivos') {
                        aspectosPositivos.push(content);
                    } else if (currentSection === 'mejora') {
                        areasMejora.push(content);
                    }
                }
            }
        });
        
        // Construir HTML solo con secciones que tienen contenido
        let evaluationHTML = '';
        if (puntuacion) {
            evaluationHTML += '<div class="feedback-score">' + puntuacion + '</div>';
        }
        
        if (aspectosPositivos.length > 0) {
            evaluationHTML += '<div class="feedback-section"><strong>✅ ASPECTOS POSITIVOS:</strong></div>';
            aspectosPositivos.forEach(item => {
                evaluationHTML += '<div class="feedback-item">• ' + item + '</div>';
            });
        }
        
        if (areasMejora.length > 0) {
            evaluationHTML += '<div class="feedback-section"><strong>💡 AREAS DE MEJORA:</strong></div>';
            areasMejora.forEach(item => {
                evaluationHTML += '<div class="feedback-item">• ' + item + '</div>';
            });
        }
        
        feedbackDiv.innerHTML = `
            <div class="scenario-feedback">
                <div class="test-part">PARTE 3</div>
                <h4>📋 Evaluacion Final</h4>
                <div class="feedback-content">
                    ${evaluationHTML}
                    
                    <div class="final-results">
                        <h4>🎯 Resultado Final del Test</h4>
                        <div class="final-score-breakdown">
                            <div class="score-item">
                                <span class="score-label">Parte 1 (Preguntas):</span>
                                <span class="score-value">${part1Score.toFixed(0)}%</span>
                            </div>
                            <div class="score-item">
                                <span class="score-label">Parte 2 (Escenario):</span>
                                <span class="score-value">${part2Score}/10</span>
                            </div>
                        </div>
                        <div class="final-level-badge">
                            <span class="level-label">Tu Nivel:</span>
                            <span class="level-badge level-${finalLevel}">${finalLevel}</span>
                        </div>
                        <p class="final-message">
                            ${finalLevel === 'Senior' ? '¡Excelente! Tienes un dominio avanzado del tema.' :
                              finalLevel === 'Mid' ? 'Buen trabajo. Tienes conocimientos solidos, sigue practicando.' :
                              'Sigue estudiando y practicando para mejorar tus habilidades.'}
                        </p>
                    </div>
                </div>
            </div>
        `;
        
        // Ocultar botón
        if (submitBtn) submitBtn.style.display = 'none';
        
        feedbackDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
    } catch (error) {
        console.error('Error:', error);
        alert('Error al evaluar respuesta. Intenta de nuevo.');
        textarea.disabled = false;
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = '📤 Enviar Respuesta';
        }
    }
}

// Mostrar alineación de CV
function showCVAlignment(role, buttonContainer) {
    buttonContainer.remove();
    addMessage('Quiero alinear mi CV', 'user');
    
    // Deshabilitar input siempre
    disableInput();
    
    // Crear botones para subir CV o generar template
    const cvOptionsContainer = document.createElement('div');
    cvOptionsContainer.className = 'action-buttons';
    cvOptionsContainer.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0;';
    
    const uploadBtn = document.createElement('button');
    uploadBtn.className = 'quick-btn';
    uploadBtn.style.cssText = 'margin: 0; flex: 1;';
    uploadBtn.innerHTML = `<span class="quick-icon">📤</span><span>Subir mi CV (PDF)</span>`;
    uploadBtn.onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.pdf';
        input.onchange = (e) => handleCVUpload(e.target.files[0], role, cvOptionsContainer);
        input.click();
    };
    
    const templateBtn = document.createElement('button');
    templateBtn.className = 'quick-btn';
    templateBtn.style.cssText = 'margin: 0; flex: 1;';
    templateBtn.innerHTML = `<span class="quick-icon">📄</span><span>Generar Template ATS</span>`;
    templateBtn.onclick = () => generateCVTemplate(role, cvOptionsContainer);
    
    cvOptionsContainer.appendChild(uploadBtn);
    cvOptionsContainer.appendChild(templateBtn);
    chatContainer.appendChild(cvOptionsContainer);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Funciones para habilitar/deshabilitar input
function enableInput() {
    if (messageInput) {
        messageInput.disabled = false;
        messageInput.placeholder = 'Escribe tus respuestas aquí...';
    }
}

function disableInput() {
    if (messageInput) {
        messageInput.disabled = true;
        messageInput.placeholder = 'Usa los botones para interactuar...';
    }
}

// Manejar subida de CV
async function handleCVUpload(file, role, cvOptionsContainer) {
    if (!file) return;
    
    cvOptionsContainer.remove();
    addMessage(`Archivo subido: ${file.name}`, 'user');
    showTypingIndicator();
    
    try {
        // Leer el contenido del PDF
        const fileReader = new FileReader();
        
        fileReader.onload = async function(e) {
            try {
                const typedarray = new Uint8Array(e.target.result);
                
                // Usar PDF.js para extraer texto
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                let cvText = '';
                
                // Extraer texto de todas las páginas
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    cvText += pageText + '\n';
                }
                
                console.log('CV extraído:', cvText.substring(0, 200));
                
                // Enviar el CV real al servidor
                const response = await fetch(apiUrl('/api/align-cv'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        role, 
                        currentCV: cvText,
                        userId 
                    })
                });
                
                const data = await response.json();
                removeTypingIndicator();
                
                // Mostrar solo mensaje breve
                addMessage(`✅ CV analizado y mejorado para ${role}. Descarga el PDF para ver el resultado.`, 'bot');
                
                // Guardar CV en variable global para descarga
                window.lastGeneratedCV = data.cvAnalysis;
                
                // Botón para descargar CV mejorado
                addDownloadCVButton(role);
            } catch (pdfError) {
                console.error('Error procesando PDF:', pdfError);
                removeTypingIndicator();
                addMessage('Error al leer el PDF. Por favor intenta con otro archivo.', 'bot');
            }
        };
        
        fileReader.onerror = function() {
            removeTypingIndicator();
            addMessage('Error al leer el archivo.', 'bot');
        };
        
        fileReader.readAsArrayBuffer(file);
        
    } catch (error) {
        console.error('Error:', error);
        removeTypingIndicator();
        addMessage('Error al procesar el CV.', 'bot');
    }
}

// Generar template de CV
async function generateCVTemplate(role, cvOptionsContainer) {
    cvOptionsContainer.remove();
    addMessage('Generar template ATS optimizado', 'user');
    showTypingIndicator();
    
    try {
        const response = await fetch('/api/align-cv', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                role, 
                currentCV: null,
                userId 
            })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        
        // Mostrar solo mensaje breve
        addMessage(`✅ CV generado para ${role}. Descarga el PDF para ver el contenido completo.`, 'bot');
        
        // Guardar CV en variable global para descarga
        window.lastGeneratedCV = data.cvAnalysis;
        
        // Botón para descargar CV como PDF
        addDownloadCVButton(role);
    } catch (error) {
        removeTypingIndicator();
        addMessage('Error al generar template.', 'bot');
    }
}

// Agregar botón para descargar CV
function addDownloadCVButton(role) {
    if (!chatContainer) return;
    
    const buttonDiv = document.createElement('div');
    buttonDiv.className = 'action-buttons';
    buttonDiv.style.cssText = 'display: flex; gap: 8px; margin: 16px 0;';

    const button = document.createElement('button');
    button.className = 'quick-btn';
    button.style.cssText = 'margin: 0; flex: 1;';
    button.innerHTML = `<span class="quick-icon">📥</span><span>Descargar CV (PDF)</span>`;
    button.onclick = () => {
        downloadCVPDF(role);
        buttonDiv.remove();
        addActionButtons(role, ['cv']);
    };

    buttonDiv.appendChild(button);
    chatContainer.appendChild(buttonDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Descargar trayectoria como PDF (mejorado)
async function downloadTrainingPDF(role, buttonContainer) {
    buttonContainer.remove();
    showTypingIndicator();
    
    // Deshabilitar input siempre
    disableInput();
    
    try {
        const response = await fetch(apiUrl('/api/get-trajectory'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, userId })
        });
        
        const data = await response.json();
        removeTypingIndicator();
        
        // Crear PDF mejorado
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 20;
        const maxWidth = pageWidth - 2 * margin;
        let yPosition = margin;
        
        // Header con color
        doc.setFillColor(99, 102, 241);
        doc.rect(0, 0, pageWidth, 40, 'F');
        
        // Título principal
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(24);
        doc.text('SKILLPATH AI', margin, 18);
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text(`Trayectoria de Capacitación`, margin, 28);
        
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text(role, margin, 36);
        
        yPosition = 55;
        
        // Contenido
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        
        const lines = data.trajectory.split('\n');
        let inModule = false;
        
        lines.forEach(line => {
            if (yPosition > pageHeight - margin - 10) {
                doc.addPage();
                yPosition = margin;
            }
            
            line = line.trim();
            
            // Detectar titulos y aplicar formato
            if (line.includes('===')) {
                return; // Skip separadores
            } else if (line.startsWith('TRAYECTORIA DE CAPACITACION:')) {
                // Titulo principal ya esta en header, skip
                return;
            } else if (line.startsWith('Duracion:')) {
                // Info de duracion
                doc.setFillColor(240, 240, 255);
                doc.roundedRect(margin - 5, yPosition - 5, maxWidth + 10, 10, 2, 2, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9);
                doc.setTextColor(99, 102, 241);
                doc.text(line, margin, yPosition);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                yPosition += 15;
            } else if (line.match(/^MODULO \d+:/)) {
                // Modulo header con estilo
                if (inModule) yPosition += 5;
                doc.setFillColor(99, 102, 241);
                doc.roundedRect(margin - 5, yPosition - 6, maxWidth + 10, 12, 2, 2, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(12);
                doc.text(line, margin, yPosition);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                yPosition += 15;
                inModule = true;
            } else if (line.match(/^[A-Z\s&]+$/) && line.length > 3 && line.length < 50) {
                // Subtitulos (todo mayusculas)
                yPosition += 3;
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(11);
                doc.setTextColor(139, 92, 246);
                doc.text(line, margin, yPosition);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                yPosition += 8;
            } else if (line.startsWith('Competencias:')) {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10);
                doc.setTextColor(236, 72, 153);
                doc.text(line, margin, yPosition);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                yPosition += 7;
            } else if (line.startsWith('•') || line.startsWith('-')) {
                // Bullet points con color
                doc.setTextColor(60, 60, 60);
                doc.setFontSize(9);
                const bulletText = line.substring(1).trim();
                const wrapped = doc.splitTextToSize(bulletText, maxWidth - 10);
                wrapped.forEach((l, idx) => {
                    if (yPosition > pageHeight - margin - 10) {
                        doc.addPage();
                        yPosition = margin;
                    }
                    if (idx === 0) {
                        doc.text('-', margin + 2, yPosition);
                        doc.text(l, margin + 8, yPosition);
                    } else {
                        doc.text(l, margin + 8, yPosition);
                    }
                    yPosition += 5;
                });
                doc.setTextColor(0, 0, 0);
                doc.setFontSize(10);
            } else if (line.startsWith('Como aprenderlo:')) {
                // Recomendaciones con estilo
                doc.setFillColor(250, 250, 250);
                const textHeight = 8;
                doc.roundedRect(margin - 3, yPosition - 4, maxWidth + 6, textHeight, 1, 1, 'F');
                doc.setFont('helvetica', 'italic');
                doc.setTextColor(100, 100, 100);
                doc.setFontSize(8);
                const wrapped = doc.splitTextToSize(line, maxWidth - 4);
                wrapped.forEach(l => {
                    if (yPosition > pageHeight - margin - 10) {
                        doc.addPage();
                        yPosition = margin;
                    }
                    doc.text(l, margin, yPosition);
                    yPosition += 4;
                });
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(0, 0, 0);
                doc.setFontSize(10);
                yPosition += 3;
            } else if (line.trim() && line.length > 0) {
                // Texto normal
                doc.setFontSize(9);
                const wrapped = doc.splitTextToSize(line, maxWidth);
                wrapped.forEach(l => {
                    if (yPosition > pageHeight - margin - 10) {
                        doc.addPage();
                        yPosition = margin;
                    }
                    doc.text(l, margin, yPosition);
                    yPosition += 5;
                });
                doc.setFontSize(10);
            } else {
                yPosition += 2;
            }
        });
        
        // Footer en cada pagina
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text(`Pagina ${i} de ${totalPages}`, pageWidth - margin - 20, pageHeight - 10);
            doc.text('SkillPath AI - Tu plataforma de capacitacion', margin, pageHeight - 10);
        }
        
        doc.save(`SkillPath_AI_${role.replace(/\s+/g, '_')}.pdf`);
        addMessage('✅ Material descargado como PDF.', 'bot');
        
        // Mostrar botones restantes
        addActionButtons(role, ['download']);
    } catch (error) {
        removeTypingIndicator();
        addMessage('Error al generar PDF.', 'bot');
    }
}

// Descargar CV como PDF (mejorado con diseño atractivo ATS-friendly)
function downloadCVPDF(role) {
    // Usar el CV guardado en lugar del mensaje
    const cvText = window.lastGeneratedCV || 'CV no disponible';
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const maxWidth = pageWidth - 2 * margin;
    let yPosition = margin;
    
    // Header con color sutil (ATS-friendly)
    doc.setFillColor(240, 242, 255);
    doc.rect(0, 0, pageWidth, 35, 'F');
    
    // Título principal
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(30, 58, 138);
    doc.text('CURRICULUM VITAE', margin, 15);
    
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text(role, margin, 25);
    
    yPosition = 45;
    
    // Contenido con formato mejorado
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    
    const lines = cvText.split('\n');
    let inSection = false;
    
    lines.forEach(line => {
        if (yPosition > pageHeight - margin - 10) {
            doc.addPage();
            yPosition = margin;
        }
        
        line = line.trim();
        
        // Detectar secciones principales
        if (line.match(/^(PERFIL PROFESIONAL|EXPERIENCIA PROFESIONAL|HABILIDADES|EDUCACION|CERTIFICACIONES|PROYECTOS|LOGROS)/i)) {
            // Sección principal con fondo
            yPosition += 5;
            doc.setFillColor(30, 58, 138);
            doc.rect(margin - 3, yPosition - 6, maxWidth + 6, 10, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.text(line, margin, yPosition);
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            yPosition += 12;
            inSection = true;
        } else if (line.match(/^[A-Z][a-zA-Z\s]+\|/)) {
            // Título de trabajo/educación (formato: "Cargo | Empresa")
            yPosition += 3;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(30, 58, 138);
            const wrapped = doc.splitTextToSize(line, maxWidth);
            wrapped.forEach(l => {
                if (yPosition > pageHeight - margin - 10) {
                    doc.addPage();
                    yPosition = margin;
                }
                doc.text(l, margin, yPosition);
                yPosition += 5;
            });
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            yPosition += 2;
        } else if (line.match(/^\d{4}\s*-\s*\d{4}/) || line.match(/^\d{4}\s*-\s*Presente/i)) {
            // Fechas
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.text(line, margin, yPosition);
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            yPosition += 6;
        } else if (line.startsWith('•') || line.startsWith('-')) {
            // Bullets con mejor formato
            doc.setFontSize(9);
            doc.setTextColor(60, 60, 60);
            const bulletText = line.substring(1).trim();
            const wrapped = doc.splitTextToSize(bulletText, maxWidth - 8);
            wrapped.forEach((l, idx) => {
                if (yPosition > pageHeight - margin - 10) {
                    doc.addPage();
                    yPosition = margin;
                }
                if (idx === 0) {
                    doc.setTextColor(30, 58, 138);
                    doc.text('•', margin + 2, yPosition);
                    doc.setTextColor(60, 60, 60);
                    doc.text(l, margin + 8, yPosition);
                } else {
                    doc.text(l, margin + 8, yPosition);
                }
                yPosition += 4.5;
            });
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(10);
        } else if (line.startsWith('KEYWORDS ATS:') || line.startsWith('Keywords:')) {
            // Keywords con fondo especial
            yPosition += 5;
            doc.setFillColor(254, 249, 195);
            const keywordsHeight = 8;
            doc.roundedRect(margin - 3, yPosition - 5, maxWidth + 6, keywordsHeight, 2, 2, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(133, 77, 14);
            doc.text('KEYWORDS ATS:', margin, yPosition);
            yPosition += 5;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            const keywordsText = line.replace(/^KEYWORDS ATS:/i, '').replace(/^Keywords:/i, '').trim();
            const wrapped = doc.splitTextToSize(keywordsText, maxWidth - 4);
            wrapped.forEach(l => {
                if (yPosition > pageHeight - margin - 10) {
                    doc.addPage();
                    yPosition = margin;
                }
                doc.text(l, margin, yPosition);
                yPosition += 4;
            });
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(10);
            yPosition += 3;
        } else if (line.trim() && line.length > 0) {
            // Texto normal
            doc.setFontSize(9);
            doc.setTextColor(60, 60, 60);
            const wrapped = doc.splitTextToSize(line, maxWidth);
            wrapped.forEach(l => {
                if (yPosition > pageHeight - margin - 10) {
                    doc.addPage();
                    yPosition = margin;
                }
                doc.text(l, margin, yPosition);
                yPosition += 4.5;
            });
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(10);
        } else {
            yPosition += 2;
        }
    });
    
    // Footer en cada página
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin - 20, pageHeight - 8);
        doc.text('Generado por SkillPath AI', margin, pageHeight - 8);
    }
    
    doc.save(`CV_${role.replace(/\s+/g, '_')}.pdf`);
    addMessage('✅ CV descargado como PDF.', 'bot');
}

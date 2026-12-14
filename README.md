No projecto sgSchool (Laravel 13, PHP 8.3), melhora o app/Http/Controllers/Admin/RegistrationController.php em 4 etapas, por esta ordem.

ETAPA 1 - Corrigir erros
- update(): troca route('registrations.', $registration) por route('registrations.index').
- storeFromEnrollment(): valida que courseId é um dos cursos da candidatura e que schoolClassId e period são válidos.
- storeDirect(): adiciona validação.
- update(): valida todos os campos e não permitas alterar o studentId.
- Número de estudante: cria uma migration com índice unique em registrations.studentId (verifica antes se há repetidos) e garante que não se repete em gravações simultâneas.

ETAPA 2 - Form Requests
- Cria StoreRegistrationRequest e UpdateRegistrationRequest.
- Passa para lá a validação, com mensagens em português, e usa $request->validated().

ETAPA 3 - Models
- Enrollment: método courses() (os 3 cursos, sem vazios nem repetidos) e scope pending().
- Registration: método estático nextStudentId(), com o mesmo formato (ex.: AL-11126).

ETAPA 4 - Limpeza
- Procura nas views e rotas antes de apagar: storeDirect(), studentIdToken, academicYears, academicYearId, roomId, courses e selectedCourseId.
- Só remove o que não for usado. Em caso de dúvida, pergunta-me.
- Usa Route::resource para as matrículas, se ainda não usar, sem mudar nomes nem URLs.

Regras:
- Faz uma etapa de cada vez e espera o meu OK antes da seguinte.
- Não mudes o layout, o funcionamento, os nomes das colunas nem o formato do número de estudante.
- Código simples, camelCase, sem pacotes novos, com comentários curtos em português nas partes importantes.
- No fim de cada etapa, diz o que alteraste e como testar.

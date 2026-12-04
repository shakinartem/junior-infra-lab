# Ansible deployment

Роль Ansible в проекте намеренно безопасна по умолчанию: она проверяет конфигурацию
и наличие инструментов, но не запускает Compose без явного флага.

```bash
cd ansible
ansible-inventory -i inventories/dev/hosts.yml --graph
ansible-playbook -i inventories/dev/hosts.yml playbooks/site.yml --syntax-check
ansible-playbook -i inventories/dev/hosts.yml playbooks/site.yml --check --diff
ansible-playbook -i inventories/dev/hosts.yml playbooks/site.yml -e infra_lab_start_compose=true
```

## Окружения

- `dev` — локальная проверка на localhost;
- `stage` — отдельный inventory-шаблон для тестовой VM;
- переменные окружения лежат рядом с inventory: `inventories/<env>/group_vars/all.yml`.

Секреты не хранятся в открытом виде. При добавлении реальных секретов используйте
`inventories/<env>/group_vars/vault.yml`, `ansible-vault` и внешний защищённый ввод пароля.

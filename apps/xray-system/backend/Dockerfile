FROM python:3.12-slim

# Microsoft ODBC Driver 18 for SQL Server.
# Required by pyodbc to connect to MOR and PCC MSSQL databases.
# openssl_legacy.cnf re-enables TLS 1.0 for SQL Server 2008 pre-login.
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl gnupg apt-transport-https ca-certificates \
  && curl -fsSL https://packages.microsoft.com/keys/microsoft.asc \
     | gpg --dearmor -o /usr/share/keyrings/microsoft.gpg \
  && curl -fsSL https://packages.microsoft.com/config/debian/12/prod.list \
     > /etc/apt/sources.list.d/mssql-release.list \
  && apt-get update \
  && ACCEPT_EULA=Y apt-get install -y --no-install-recommends msodbcsql18 unixodbc-dev \
  && apt-get purge -y curl gnupg apt-transport-https \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps as a separate layer so code changes don't re-install.
COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY app/ app/
COPY run.py openssl_legacy.cnf ./

RUN mkdir -p data

EXPOSE 8000
CMD ["python", "run.py"]

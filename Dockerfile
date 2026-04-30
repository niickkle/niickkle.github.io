FROM python:3.12

WORKDIR /code

ADD requirements.txt ./

RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

COPY ./ /code
